/**
 * FNAF What If Studio — Full 2.5D Illustrated TOI-Histoire Character Library
 * All 10 iconic FNAF characters + multi-pose Night Guard ("You") rendered at 512x768
 * with ONE clean continuous deep-indigo (#22144a) ink contour, 5-finger cartoon hands,
 * clothing creases, laced sneakers, and customDepthMaterial silhouette shadows in 3D space!
 */

import * as THREE from '/three/three.module.js';

const INK = '#22144a';

function sf(c, fill, lw = 9) {
  if (fill) { c.fillStyle = fill; c.fill(); }
  c.strokeStyle = INK;
  c.lineWidth = lw;
  c.lineJoin = 'round';
  c.lineCap = 'round';
  c.stroke();
}

function drawToiHand(c, x, y, sc = 1, rot = 0, grip = false) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.scale(sc, sc);
  c.beginPath();
  if (grip) {
    c.roundRect(-18, -16, 36, 32, 12);
    sf(c, '#ffffff', 7.5);
    c.strokeStyle = INK; c.lineWidth = 4.5;
    c.beginPath(); c.moveTo(-4, -14); c.lineTo(-4, 14); c.stroke();
    c.beginPath(); c.moveTo(8, -14); c.lineTo(8, 14); c.stroke();
  } else {
    c.arc(0, 0, 17, 0, Math.PI * 2);
    sf(c, '#ffffff', 7.5);
    const fingers = [[-16, -8, -26, -16], [-10, 10, -18, 26], [0, 14, -2, 31], [10, 12, 14, 28], [16, 4, 24, 14]];
    for (const [x0, y0, x1, y1] of fingers) {
      c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1);
      c.strokeStyle = INK; c.lineWidth = 11; c.lineCap = 'round'; c.stroke();
      c.strokeStyle = '#ffffff'; c.lineWidth = 4.5; c.stroke();
    }
  }
  c.restore();
}

function drawToiSneaker(c, x, y, dir = 1, rot = 0) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.scale(dir, 1);
  c.beginPath();
  c.moveTo(-26, -18); c.lineTo(14, -18);
  c.quadraticCurveTo(42, -16, 46, 6); c.lineTo(46, 18); c.lineTo(-28, 18); c.closePath();
  sf(c, '#1e2c59', 8);
  c.beginPath(); c.roundRect(-28, 10, 76, 11, 5); sf(c, '#f8fafc', 6);
  c.beginPath(); c.arc(36, 4, 11, -Math.PI * 0.5, Math.PI * 0.1); c.lineTo(36, 10); c.closePath();
  c.fillStyle = '#f8fafc'; c.fill();
  c.strokeStyle = '#e2e8f0'; c.lineWidth = 4;
  c.beginPath(); c.moveTo(4, -10); c.lineTo(16, -6); c.stroke();
  c.beginPath(); c.moveTo(10, -2); c.lineTo(22, 2); c.stroke();
  c.restore();
}

export function createCharacterCard(widthWorld, heightWorld, drawFn) {
  const cv = document.createElement('canvas');
  cv.width = 512;
  cv.height = 768;
  const ctx = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;

  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    alphaTest: 0.42,
    transparent: false,
    roughness: 0.65,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });

  const geo = new THREE.PlaneGeometry(widthWorld, heightWorld);
  geo.translate(0, heightWorld * 0.5, 0);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.customDepthMaterial = new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking,
    map: tex,
    alphaTest: 0.42,
  });

  mesh.userData.update = function (state, t) {
    ctx.clearRect(0, 0, 512, 768);
    drawFn(ctx, state || {}, t || 0);
    tex.needsUpdate = true;
  };
  mesh.userData.update({}, 0);
  return mesh;
}

// ============================================================================
// 1. NIGHT GUARD HERO ("YOU") — 6 Expressive Illustrated TOI Poses!
// ============================================================================
function drawGuardHeadFront(c, mood, t) {
  c.beginPath(); c.arc(0, 0, 78, 0, Math.PI * 2); sf(c, '#ffffff', 10);
  c.fillStyle = 'rgba(165, 160, 225, 0.26)';
  c.beginPath(); c.arc(28, 14, 54, 0, Math.PI * 2); c.fill();
  const blink = Math.sin(t * 1.4) > 0.965 && mood !== 'panic';

  if (mood === 'panic') {
    for (const ex of [-26, 28]) {
      c.beginPath(); c.ellipse(ex, -6, 20, 24, 0, 0, Math.PI * 2); sf(c, '#ffffff', 7);
      c.fillStyle = INK; c.beginPath(); c.arc(ex + 4, -6, 6.5, 0, Math.PI * 2); c.fill();
    }
    c.strokeStyle = INK; c.lineWidth = 8.5; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-48, -38); c.lineTo(-10, -28); c.stroke();
    c.beginPath(); c.moveTo(12, -28); c.lineTo(50, -38); c.stroke();
    c.beginPath(); c.ellipse(2, 34, 18, 22, 0, 0, Math.PI * 2); sf(c, '#4c0d19', 7);
    c.beginPath(); c.moveTo(-62, -24); c.quadraticCurveTo(-76, 2, -62, 12); c.quadraticCurveTo(-48, 2, -62, -24);
    sf(c, '#38bdf8', 5);
  } else if (mood === 'determined') {
    for (const ex of [-26, 28]) {
      c.fillStyle = INK; c.beginPath(); c.ellipse(ex, -4, 13, blink ? 3 : 15, 0, 0, Math.PI * 2); c.fill();
      if (!blink) { c.fillStyle = '#ffffff'; c.beginPath(); c.arc(ex + 4, -8, 4, 0, Math.PI * 2); c.fill(); }
    }
    c.strokeStyle = INK; c.lineWidth = 8.5; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-48, -34); c.lineTo(-10, -20); c.stroke();
    c.beginPath(); c.moveTo(12, -20); c.lineTo(50, -34); c.stroke();
    c.lineWidth = 7; c.beginPath(); c.moveTo(-18, 30); c.lineTo(20, 28); c.stroke();
  } else if (mood === 'happy') {
    for (const ex of [-26, 28]) {
      c.fillStyle = INK; c.beginPath(); c.ellipse(ex, -4, 13, blink ? 3 : 15, 0, 0, Math.PI * 2); c.fill();
      if (!blink) { c.fillStyle = '#ffffff'; c.beginPath(); c.arc(ex + 4, -8, 4, 0, Math.PI * 2); c.fill(); }
    }
    c.strokeStyle = INK; c.lineWidth = 8; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-44, -28); c.lineTo(-12, -30); c.stroke();
    c.beginPath(); c.moveTo(14, -30); c.lineTo(46, -28); c.stroke();
    c.beginPath(); c.arc(2, 18, 24, 0.12, Math.PI - 0.12); sf(c, '#ffffff', 6.5);
  } else {
    for (const ex of [-26, 28]) {
      c.fillStyle = INK;
      if (blink) { c.fillRect(ex - 14, -5, 28, 5); }
      else {
        c.beginPath(); c.arc(ex, -4, 14, 0, Math.PI); c.closePath(); c.fill();
        c.strokeStyle = INK; c.lineWidth = 6; c.beginPath(); c.moveTo(ex - 16, -4); c.lineTo(ex + 16, -4); c.stroke();
      }
    }
    c.strokeStyle = INK; c.lineWidth = 8; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-44, -26); c.lineTo(-12, -24); c.stroke();
    c.beginPath(); c.moveTo(14, -28); c.quadraticCurveTo(30, -34, 48, -24); c.stroke();
    c.beginPath(); c.moveTo(-14, 30); c.quadraticCurveTo(8, 36, 26, 22); c.stroke();
  }
  c.beginPath(); c.arc(0, -18, 79, Math.PI * 1.04, Math.PI * 1.96); c.closePath(); sf(c, '#1e3a8a', 10);
  c.beginPath(); c.ellipse(18, -30, 68, 15, 0.05, 0, Math.PI * 2); sf(c, '#142459', 8);
  c.beginPath(); c.arc(0, -56, 11, 0, Math.PI * 2); sf(c, '#facc15', 5);
}

function drawFreddyMaskIllustration(c) {
  for (const sx of [-70, 70]) {
    c.beginPath(); c.arc(sx, -68, 28, 0, Math.PI * 2); sf(c, '#9a6332', 9);
    c.beginPath(); c.arc(sx, -68, 14, 0, Math.PI * 2); c.fillStyle = '#5c3818'; c.fill();
  }
  c.beginPath();
  c.moveTo(-82, -10); c.quadraticCurveTo(-84, -84, 0, -84); c.quadraticCurveTo(84, -84, 82, -10);
  c.quadraticCurveTo(96, 44, 58, 66); c.quadraticCurveTo(0, 80, -58, 66); c.quadraticCurveTo(-96, 44, -82, -10);
  c.closePath(); sf(c, '#a16634', 10);
  c.fillStyle = 'rgba(72, 38, 12, 0.25)'; c.beginPath(); c.ellipse(-42, 8, 36, 62, 0, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.ellipse(8, 28, 56, 36, 0, 0, Math.PI * 2); sf(c, '#d8a56a', 8);
  c.fillStyle = '#5c3818';
  for (const [fx, fy] of [[-24, 24], [-14, 34], [32, 24], [42, 34]]) { c.beginPath(); c.arc(fx, fy, 4, 0, Math.PI * 2); c.fill(); }
  c.beginPath(); c.ellipse(8, 6, 22, 13, 0, 0, Math.PI * 2); sf(c, '#161124', 6);
  for (const sx of [-26, 38]) {
    c.beginPath(); c.ellipse(sx, -24, 22, 20, 0, 0, Math.PI * 2); sf(c, '#0b0812', 7);
    c.fillStyle = '#ffffff'; c.beginPath(); c.arc(sx + 4, -24, 7.5, 0, Math.PI * 2); c.fill();
  }
  c.beginPath(); c.roundRect(-36, -126, 72, 46, 8); sf(c, '#19142b', 8);
  c.beginPath(); c.roundRect(-52, -84, 104, 14, 6); sf(c, '#19142b', 8);
}

export function createGuardCard() {
  return createCharacterCard(1.75, 2.62, (c, state, t) => {
    const pose = state.pose || 'stand';
    const mood = state.mood || 'cool';
    const maskOn = !!state.maskOn || pose === 'sit_mask_coffee';
    const holding = state.holding || (pose === 'sit_mask_coffee' ? 'coffee' : 'flashlight');
    const breathe = Math.sin(t * 3.0) * 4;

    c.save();
    if (pose === 'sprint_profile' || pose === 'walk_profile') {
      const spd = pose === 'sprint_profile' ? 13 : 6.5;
      const amp = pose === 'sprint_profile' ? 0.78 : 0.42;
      const stride = Math.sin(t * spd);
      const bob = Math.abs(Math.cos(t * spd)) * (pose === 'sprint_profile' ? 18 : 8);
      c.translate(256, 465 - bob);

      // Back arm
      c.save(); c.translate(-12, -55); c.rotate(0.45 - stride * amp);
      c.beginPath(); c.roundRect(-18, 0, 36, 108, 18); sf(c, '#1652c0', 9);
      drawToiHand(c, 0, 112, 0.95, 0.2, false); c.restore();
      // Back leg
      c.save(); c.translate(-6, 52); c.rotate(-stride * amp - 0.1);
      c.beginPath(); c.roundRect(-22, 0, 44, 112, 18); sf(c, '#16224a', 9);
      c.translate(0, 102); c.rotate(Math.max(0.12, stride * amp * 1.15 + 0.45));
      c.beginPath(); c.roundRect(-19, 0, 38, 102, 16); sf(c, '#16224a', 9);
      drawToiSneaker(c, 6, 104, 1, 0.10); c.restore();

      // Torso + Side-Profile Head
      c.save(); c.rotate(pose === 'sprint_profile' ? 0.24 : 0.08);
      c.beginPath(); c.roundRect(-56, -86, 112, 152, [44, 44, 24, 24]); sf(c, '#1d6ff2', 10);
      c.fillStyle = 'rgba(18, 36, 110, 0.28)'; c.beginPath(); c.roundRect(-50, -76, 36, 134, 18); c.fill();
      c.beginPath(); c.roundRect(-56, 36, 112, 22, 6); sf(c, '#18142e', 7);
      c.beginPath(); c.roundRect(14, 34, 28, 26, 5); sf(c, '#facc15', 6);
      c.beginPath(); c.arc(28, -26, 13, 0, Math.PI * 2); sf(c, '#facc15', 5.5);

      c.save(); c.translate(16, -152); c.rotate(-0.12);
      c.beginPath(); c.arc(0, 0, 74, 0, Math.PI * 2); sf(c, '#ffffff', 10);
      c.fillStyle = 'rgba(165, 160, 225, 0.26)'; c.beginPath(); c.arc(-26, 14, 52, 0, Math.PI * 2); c.fill();
      c.fillStyle = INK; c.beginPath(); c.ellipse(46, -4, 11, 13, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#ffffff'; c.beginPath(); c.arc(49, -8, 3.5, 0, Math.PI * 2); c.fill();
      c.strokeStyle = INK; c.lineWidth = 8; c.lineCap = 'round';
      c.beginPath(); c.moveTo(26, -28); c.lineTo(60, -18); c.stroke();
      c.lineWidth = 6.5; c.beginPath(); c.moveTo(36, 28); c.quadraticCurveTo(54, 32, 64, 22); c.stroke();
      c.beginPath(); c.arc(0, -14, 75, Math.PI * 1.04, Math.PI * 1.94); c.closePath(); sf(c, '#1e3a8a', 10);
      c.beginPath(); c.ellipse(44, -26, 56, 14, 0.08, 0, Math.PI * 2); sf(c, '#142459', 8);
      c.beginPath(); c.arc(28, -50, 10, 0, Math.PI * 2); sf(c, '#facc15', 5);
      c.restore(); c.restore();

      // Front leg
      c.save(); c.translate(10, 52); c.rotate(stride * amp - 0.1);
      c.beginPath(); c.roundRect(-22, 0, 44, 112, 18); sf(c, '#1e2d5c', 9);
      c.translate(0, 102); c.rotate(Math.max(0.10, -stride * amp * 1.15 + 0.42));
      c.beginPath(); c.roundRect(-19, 0, 38, 102, 16); sf(c, '#1e2d5c', 9);
      drawToiSneaker(c, 6, 104, 1, 0.06); c.restore();

      // Front arm holding flashlight forward!
      c.save(); c.translate(16, -42); c.rotate(-1.25 + Math.sin(t * spd) * 0.07);
      c.beginPath(); c.roundRect(-18, 0, 36, 106, 18); sf(c, '#1d6ff2', 9);
      c.save(); c.translate(0, 112); c.rotate(1.25);
      c.beginPath(); c.roundRect(-12, -16, 62, 32, 8); sf(c, '#334155', 7);
      c.beginPath(); c.roundRect(44, -22, 18, 44, 6); sf(c, '#facc15', 6.5);
      c.restore();
      drawToiHand(c, 0, 108, 0.95, 0, true); c.restore();

    } else if (pose === 'sit_mask_coffee' || pose === 'sit_chair') {
      c.translate(256, 470 + breathe);
      for (const side of [-1, 1]) {
        c.save(); c.translate(side * 28, 72);
        c.beginPath(); c.roundRect(-22, -16, 102, 46, 20); sf(c, side < 0 ? '#16224a' : '#1e2d5c', 9);
        c.beginPath(); c.roundRect(52, 8, 42, 148, 18); sf(c, side < 0 ? '#16224a' : '#1e2d5c', 9);
        drawToiSneaker(c, 80, 158, 1, 0); c.restore();
      }
      c.beginPath(); c.roundRect(-64, -84, 128, 168, [44, 44, 24, 24]); sf(c, '#1d6ff2', 10);
      c.fillStyle = 'rgba(18, 36, 110, 0.25)'; c.beginPath(); c.roundRect(-58, -74, 42, 148, 18); c.fill();
      c.beginPath(); c.moveTo(-26, -82); c.lineTo(8, -46); c.lineTo(38, -82); c.closePath(); sf(c, '#f8fafc', 7);
      c.beginPath(); c.moveTo(-4, -56); c.lineTo(16, -56); c.lineTo(20, 18); c.lineTo(6, 36); c.lineTo(-8, 18); c.closePath(); sf(c, '#18142e', 6.5);
      c.beginPath(); c.arc(38, -22, 14, 0, Math.PI * 2); sf(c, '#facc15', 5.5);
      c.beginPath(); c.roundRect(-64, 52, 128, 24, 6); sf(c, '#18142e', 7.5);
      c.beginPath(); c.roundRect(-6, 48, 30, 30, 6); sf(c, '#facc15', 6);
      c.beginPath(); c.moveTo(-54, -46); c.quadraticCurveTo(-86, 18, -42, 56);
      c.strokeStyle = INK; c.lineWidth = 42; c.lineCap = 'round'; c.stroke();
      c.strokeStyle = '#1652c0'; c.lineWidth = 24; c.stroke();
      drawToiHand(c, -36, 58, 0.95, 0.3, false);

      c.save(); c.translate(4, -158);
      if (maskOn) drawFreddyMaskIllustration(c);
      else drawGuardHeadFront(c, mood, t);
      c.restore();

      c.beginPath(); c.moveTo(56, -42); c.quadraticCurveTo(106, 12, 82, -52);
      c.strokeStyle = INK; c.lineWidth = 42; c.lineCap = 'round'; c.stroke();
      c.strokeStyle = '#1d6ff2'; c.lineWidth = 24; c.stroke();
      if (holding === 'coffee') {
        c.save(); c.translate(92, -74);
        c.beginPath(); c.roundRect(-24, -26, 48, 52, 9); sf(c, '#f8fafc', 7.5);
        c.strokeStyle = INK; c.lineWidth = 7; c.beginPath(); c.arc(24, 0, 14, -Math.PI * 0.45, Math.PI * 0.45); c.stroke();
        c.strokeStyle = 'rgba(255,255,255,0.72)'; c.lineWidth = 5;
        for (const sx of [-10, 6]) { c.beginPath(); c.moveTo(sx, -34); c.quadraticCurveTo(sx + Math.sin(t * 4 + sx) * 8, -54, sx - 4, -74); c.stroke(); }
        c.restore();
      } else if (holding === 'tablet') {
        c.save(); c.translate(98, -42);
        c.beginPath(); c.roundRect(-42, -32, 84, 64, 10); sf(c, '#1e293b', 7);
        c.fillStyle = '#38bdf8'; c.fillRect(-34, -24, 68, 46);
        c.restore();
      } else {
        c.save(); c.translate(94, -56);
        c.beginPath(); c.roundRect(-12, -16, 62, 32, 8); sf(c, '#334155', 7);
        c.beginPath(); c.roundRect(44, -22, 18, 44, 6); sf(c, '#facc15', 6.5);
        c.restore();
      }
      drawToiHand(c, 74, -64, 0.95, -0.3, true);

    } else if (pose === 'kneel_repair') {
      c.translate(245, 515 + breathe * 0.6);
      c.beginPath(); c.roundRect(-62, 74, 48, 122, 20); sf(c, '#16224a', 9);
      c.beginPath(); c.roundRect(-124, 168, 92, 38, 16); sf(c, '#16224a', 9);
      drawToiSneaker(c, -126, 186, -1, 0.45);
      c.beginPath(); c.roundRect(-18, 66, 98, 46, 20); sf(c, '#1e2d5c', 9);
      c.beginPath(); c.roundRect(42, 84, 44, 118, 18); sf(c, '#1e2d5c', 9);
      drawToiSneaker(c, 74, 202, 1, 0);
      c.save(); c.rotate(0.22);
      c.beginPath(); c.roundRect(-58, -82, 116, 158, [44, 44, 24, 24]); sf(c, '#1d6ff2', 10);
      c.beginPath(); c.roundRect(-58, 44, 116, 22, 6); sf(c, '#18142e', 7);
      c.beginPath(); c.arc(28, -22, 13, 0, Math.PI * 2); sf(c, '#facc15', 5.5);
      c.save(); c.translate(14, -148); c.rotate(-0.10);
      c.beginPath(); c.arc(0, 0, 74, 0, Math.PI * 2); sf(c, '#ffffff', 10);
      for (const ex of [20, 52]) {
        c.fillStyle = INK; c.beginPath(); c.ellipse(ex, -4, 10, 12, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#ffffff'; c.beginPath(); c.arc(ex + 3, -8, 3.5, 0, Math.PI * 2); c.fill();
      }
      c.strokeStyle = INK; c.lineWidth = 7; c.lineCap = 'round';
      c.beginPath(); c.moveTo(8, -24); c.lineTo(32, -22); c.stroke();
      c.beginPath(); c.moveTo(42, -22); c.lineTo(64, -24); c.stroke();
      c.beginPath(); c.arc(36, 22, 16, 0.15, Math.PI * 0.82); c.stroke();
      c.beginPath(); c.arc(0, -14, 75, Math.PI * 1.04, Math.PI * 1.94); c.closePath(); sf(c, '#1e3a8a', 10);
      c.beginPath(); c.ellipse(42, -26, 56, 14, 0.08, 0, Math.PI * 2); sf(c, '#142459', 8);
      c.beginPath(); c.arc(26, -50, 10, 0, Math.PI * 2); sf(c, '#facc15', 5);
      c.restore(); c.restore();
      c.save(); c.translate(22, -32); c.rotate(Math.sin(t * 10) * 0.12);
      c.beginPath(); c.moveTo(0, 0); c.lineTo(96, 12);
      c.strokeStyle = INK; c.lineWidth = 40; c.lineCap = 'round'; c.stroke();
      c.strokeStyle = '#1d6ff2'; c.lineWidth = 22; c.stroke();
      c.save(); c.translate(106, 14); c.rotate(0.15);
      c.beginPath(); c.roundRect(-8, -11, 40, 22, 8); sf(c, '#ef4444', 6.5);
      c.beginPath(); c.rect(32, -4, 58, 8); sf(c, '#cbd5e1', 5); c.restore();
      drawToiHand(c, 98, 12, 0.95, 0.1, true); c.restore();

    } else {
      // FULL-BODY STANDING FRONT-3/4 (with optional Freddy mask, coffee, flashlight, or shock gesture!)
      c.translate(256, 445 + breathe);
      for (const side of [-1, 1]) {
        c.save(); c.translate(side * 34, 72);
        c.beginPath(); c.roundRect(-24, 0, 48, 200, 18); sf(c, '#1e2d5c', 9.5);
        c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.moveTo(-14, 102); c.lineTo(14, 102); c.stroke();
        drawToiSneaker(c, side * 6, 202, side > 0 ? 1 : -1, 0); c.restore();
      }
      c.beginPath(); c.roundRect(-68, -86, 136, 172, [46, 46, 24, 24]); sf(c, '#1d6ff2', 10);
      c.fillStyle = 'rgba(18, 36, 110, 0.24)'; c.beginPath(); c.roundRect(14, -76, 48, 152, 18); c.fill();
      c.beginPath(); c.moveTo(-30, -84); c.lineTo(0, -44); c.lineTo(30, -84); c.closePath(); sf(c, '#f8fafc', 7);
      c.beginPath(); c.moveTo(-10, -58); c.lineTo(10, -58); c.lineTo(14, 18); c.lineTo(0, 36); c.lineTo(-14, 18); c.closePath(); sf(c, '#18142e', 6.5);
      c.beginPath(); c.arc(36, -24, 14, 0, Math.PI * 2); sf(c, '#facc15', 5.5);
      c.beginPath(); c.roundRect(-50, -6, 30, 26, 6); sf(c, '#185cd6', 5.5);
      c.beginPath(); c.roundRect(-68, 56, 136, 24, 6); sf(c, '#18142e', 7.5);
      c.beginPath(); c.roundRect(-16, 52, 32, 30, 6); sf(c, '#facc15', 6);

      c.beginPath(); c.moveTo(-64, -48); c.quadraticCurveTo(-114, 2, -88, 58);
      c.strokeStyle = INK; c.lineWidth = 42; c.lineCap = 'round'; c.stroke();
      c.strokeStyle = '#1d6ff2'; c.lineWidth = 24; c.stroke();
      if (holding === 'coffee') {
        c.save(); c.translate(-86, 54);
        c.beginPath(); c.roundRect(-22, -26, 44, 52, 8); sf(c, '#f8fafc', 7);
        c.fillStyle = '#d97706'; c.fillRect(-19, -4, 38, 18); c.restore();
      }
      drawToiHand(c, -82, 58, 0.95, 0.2, holding === 'coffee');

      c.beginPath(); c.moveTo(64, -48); c.quadraticCurveTo(118, -14, 108, -68);
      c.strokeStyle = INK; c.lineWidth = 42; c.lineCap = 'round'; c.stroke();
      c.strokeStyle = '#1d6ff2'; c.lineWidth = 24; c.stroke();
      if (holding === 'flashlight') {
        c.save(); c.translate(116, -78);
        c.beginPath(); c.roundRect(-12, -16, 62, 32, 8); sf(c, '#334155', 7);
        c.beginPath(); c.roundRect(44, -22, 18, 44, 6); sf(c, '#facc15', 6.5); c.restore();
      }
      drawToiHand(c, 108, -82, 1.0, 0.25, holding === 'flashlight');

      c.save(); c.translate(0, -162);
      if (maskOn) drawFreddyMaskIllustration(c);
      else drawGuardHeadFront(c, mood, t);
      c.restore();
    }
    c.restore();
  });
}

// ============================================================================
// 2. WITHERED BONNIE (Faceless Indigo Rabbit + Torn Endo Leg + Glowing Red LEDs)
// ============================================================================
export function createWitheredBonnieCard() {
  return createCharacterCard(2.05, 3.10, (c, state, t) => {
    c.save(); c.translate(256, 442 + Math.sin(t * 2.2) * 5);
    c.beginPath(); c.roundRect(-72, 86, 56, 102, 20); sf(c, '#3730a3', 9);
    c.beginPath(); c.roundRect(-58, 182, 28, 92, 8); sf(c, '#475569', 7);
    c.beginPath(); c.roundRect(-84, 266, 78, 34, 14); sf(c, '#475569', 8);
    c.beginPath(); c.roundRect(16, 86, 56, 104, 20); sf(c, '#4338ca', 9);
    c.beginPath(); c.roundRect(20, 184, 52, 88, 18); sf(c, '#4338ca', 9);
    c.beginPath(); c.roundRect(12, 264, 82, 36, 16); sf(c, '#4338ca', 8.5);
    c.beginPath(); c.roundRect(-84, -92, 168, 192, 48); sf(c, '#4338ca', 10);
    c.beginPath(); c.ellipse(0, 14, 54, 68, 0, 0, Math.PI * 2); sf(c, '#6366f1', 7);
    c.beginPath(); c.moveTo(0, -64); c.lineTo(-36, -84); c.lineTo(-36, -44); c.closePath(); sf(c, '#dc2626', 7);
    c.beginPath(); c.moveTo(0, -64); c.lineTo(36, -84); c.lineTo(36, -44); c.closePath(); sf(c, '#dc2626', 7);
    c.beginPath(); c.arc(0, -64, 11, 0, Math.PI * 2); sf(c, '#ef4444', 6);
    c.beginPath(); c.roundRect(-110, -76, 34, 46, 12); sf(c, '#334155', 7);
    c.lineWidth = 7; c.lineCap = 'round';
    c.strokeStyle = '#ef4444'; c.beginPath(); c.moveTo(-102, -32); c.quadraticCurveTo(-136, 22, -118, 68); c.stroke();
    c.strokeStyle = '#38bdf8'; c.beginPath(); c.moveTo(-92, -30); c.quadraticCurveTo(-124, 34, -142, 74); c.stroke();
    c.save(); c.translate(86, -54); c.rotate(-0.28 + Math.sin(t * 2.5) * 0.08);
    c.beginPath(); c.roundRect(-22, 0, 44, 108, 18); sf(c, '#4338ca', 9);
    c.translate(0, 102); c.rotate(-0.45);
    c.beginPath(); c.roundRect(-20, 0, 40, 96, 16); sf(c, '#3730a3', 9);
    c.beginPath(); c.arc(0, 102, 24, 0, Math.PI * 2); sf(c, '#4338ca', 8); c.restore();
    c.beginPath(); c.roundRect(-26, -124, 52, 42, 8); sf(c, '#334155', 7);
    c.save(); c.translate(0, -198); c.rotate(Math.sin(t * 1.8) * 0.06);
    c.beginPath(); c.roundRect(-62, -184, 36, 118, 18); sf(c, '#4338ca', 9);
    c.save(); c.translate(42, -74); c.rotate(0.45);
    c.beginPath(); c.roundRect(-18, -110, 36, 116, 18); sf(c, '#4338ca', 9); c.restore();
    c.beginPath(); c.roundRect(-80, -78, 160, 148, 38); sf(c, '#4338ca', 10);
    c.beginPath(); c.roundRect(-62, -62, 124, 96, 16); sf(c, '#0a0712', 8);
    c.fillStyle = '#475569'; c.fillRect(-50, -4, 100, 18);
    c.fillStyle = '#f1f5f9'; for (let tx = -38; tx <= 38; tx += 19) c.fillRect(tx - 6, 14, 12, 18);
    for (const ex of [-28, 28]) {
      const g = c.createRadialGradient(ex, -28, 3, ex, -28, 32);
      g.addColorStop(0, '#ff3333'); g.addColorStop(0.45, 'rgba(255,30,40,0.55)'); g.addColorStop(1, 'rgba(255,0,0,0)');
      c.fillStyle = g; c.beginPath(); c.arc(ex, -28, 32, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#ffe4e6'; c.beginPath(); c.arc(ex, -28, 7.5, 0, Math.PI * 2); c.fill();
    }
    c.restore(); c.restore();
  });
}

// ============================================================================
// 3. WITHERED FOXY (Crimson Pirate Fox + Steel Hook + Endo Legs + Razor Teeth!)
// ============================================================================
export function createWitheredFoxyCard() {
  return createCharacterCard(2.0, 2.95, (c, state, t) => {
    const lunging = !!state.lunging;
    const stride = Math.sin(t * 11);
    c.save(); c.translate(256, 450 + Math.sin(t * 5) * 8);
    // Endo Pirate Legs
    for (const side of [-1, 1]) {
      c.save(); c.translate(side * 34, 80); c.rotate(side * stride * (lunging ? 0.5 : 0.25));
      c.beginPath(); c.roundRect(-24, 0, 48, 86, 16); sf(c, '#5c3a21', 8.5);
      c.beginPath(); c.roundRect(-14, 82, 28, 108, 8); sf(c, '#475569', 7.5);
      c.beginPath(); c.roundRect(-28, 182, 64, 30, 12); sf(c, '#475569', 8); c.restore();
    }
    // Tattered Crimson Torso + Endo Ribcage
    c.beginPath(); c.roundRect(-72, -88, 144, 180, 42); sf(c, '#b91c1c', 10);
    c.beginPath(); c.roundRect(-44, -44, 88, 74, 14); sf(c, '#334155', 7.5);
    // Left arm + Right Steel Pirate Hook Arm
    c.save(); c.translate(-74, -52); c.rotate(0.45);
    c.beginPath(); c.roundRect(-18, 0, 36, 148, 16); sf(c, '#991b1b', 8.5); c.restore();
    c.save(); c.translate(74, -52); c.rotate(lunging ? -1.4 : -0.55 + Math.sin(t * 4) * 0.14);
    c.beginPath(); c.roundRect(-18, 0, 36, 118, 16); sf(c, '#991b1b', 8.5);
    c.beginPath(); c.arc(0, 142, 30, -Math.PI * 0.65, Math.PI * 0.75);
    c.strokeStyle = INK; c.lineWidth = 22; c.lineCap = 'round'; c.stroke();
    c.strokeStyle = '#e2e8f0'; c.lineWidth = 11; c.stroke(); c.restore();
    // Fox Head + Pointed Ears + Hinged Jaw + Eyepatch
    c.save(); c.translate(0, -172);
    for (const s of [-1, 1]) {
      c.beginPath(); c.moveTo(s * 30, -56); c.lineTo(s * 76, -138); c.lineTo(s * 68, -42); c.closePath(); sf(c, '#b91c1c', 9);
    }
    c.beginPath(); c.ellipse(0, 0, 82, 68, 0, 0, Math.PI * 2); sf(c, '#b91c1c', 10);
    const jaw = lunging ? 34 : 12;
    c.beginPath(); c.roundRect(-48, 22 + jaw, 96, 36, 14); sf(c, '#7f1d1d', 8);
    c.fillStyle = '#ffffff';
    for (let tx = -34; tx <= 34; tx += 17) {
      c.beginPath(); c.moveTo(tx - 6, 22); c.lineTo(tx, 38); c.lineTo(tx + 6, 22); c.fill();
      c.beginPath(); c.moveTo(tx - 6, 24 + jaw); c.lineTo(tx, 8 + jaw); c.lineTo(tx + 6, 24 + jaw); c.fill();
    }
    c.beginPath(); c.ellipse(0, 10, 50, 26, 0, 0, Math.PI * 2); sf(c, '#dc2626', 8);
    c.beginPath(); c.ellipse(0, -2, 16, 10, 0, 0, Math.PI * 2); sf(c, '#111', 6);
    c.beginPath(); c.arc(-28, -24, 18, 0, Math.PI * 2); sf(c, '#0a0712', 6);
    c.fillStyle = '#fde047'; c.beginPath(); c.arc(-28, -24, 8, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.ellipse(28, lunging ? -46 : -24, 22, 18, lunging ? -0.3 : 0, 0, Math.PI * 2); sf(c, '#141020', 7);
    if (lunging) {
      c.beginPath(); c.arc(28, -24, 18, 0, Math.PI * 2); sf(c, '#0a0712', 6);
      c.fillStyle = '#fde047'; c.beginPath(); c.arc(28, -24, 8, 0, Math.PI * 2); c.fill();
    }
    c.restore(); c.restore();
  });
}

// ============================================================================
// 4. TOY BONNIE, BALLOON BOY, TOY CHICA, PUPPET, MANGLE, WITHERED & GOLDEN FREDDY
// ============================================================================
export function createToyBonnieCard() {
  return createCharacterCard(1.85, 2.85, (c, state, t) => {
    c.save(); c.translate(256, 452 + Math.sin(t * 3.5) * 6);
    for (const s of [-1, 1]) {
      c.beginPath(); c.roundRect(s * 34 - 24, 72, 48, 198, 20); sf(c, '#38bdf8', 9);
      c.beginPath(); c.roundRect(s * 34 - 30, 252, 64, 32, 14); sf(c, '#38bdf8', 8);
    }
    c.beginPath(); c.roundRect(-68, -86, 136, 174, 46); sf(c, '#38bdf8', 10);
    c.beginPath(); c.ellipse(0, 12, 44, 58, 0, 0, Math.PI * 2); c.fillStyle = '#bae6fd'; c.fill();
    c.beginPath(); c.moveTo(0, -58); c.lineTo(-34, -76); c.lineTo(-34, -40); c.closePath(); sf(c, '#ef4444', 7);
    c.beginPath(); c.moveTo(0, -58); c.lineTo(34, -76); c.lineTo(34, -40); c.closePath(); sf(c, '#ef4444', 7);
    for (const s of [-1, 1]) {
      c.save(); c.translate(s * 68, -48); c.rotate(s * 0.35);
      c.beginPath(); c.roundRect(-18, 0, 36, 132, 16); sf(c, '#38bdf8', 8.5); c.restore();
    }
    c.save(); c.translate(0, -162);
    for (const s of [-1, 1]) {
      c.save(); c.translate(s * 30, -64); c.rotate(s * 0.14);
      c.beginPath(); c.roundRect(-18, -112, 36, 118, 18); sf(c, '#38bdf8', 9);
      c.fillStyle = '#bae6fd'; c.beginPath(); c.roundRect(-9, -92, 18, 82, 9); c.fill(); c.restore();
    }
    c.beginPath(); c.ellipse(0, 0, 74, 66, 0, 0, Math.PI * 2); sf(c, '#38bdf8', 10);
    c.beginPath(); c.ellipse(0, 26, 52, 30, 0, 0, Math.PI * 2); sf(c, '#e0f2fe', 7.5);
    c.fillStyle = '#ef4444'; c.beginPath(); c.arc(-48, 18, 15, 0, Math.PI * 2); c.fill(); c.beginPath(); c.arc(48, 18, 15, 0, Math.PI * 2); c.fill();
    for (const ex of [-26, 26]) {
      c.beginPath(); c.arc(ex, -14, 18, 0, Math.PI * 2); sf(c, '#ffffff', 6.5);
      c.fillStyle = '#22c55e'; c.beginPath(); c.arc(ex, -14, 10, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#111'; c.beginPath(); c.arc(ex, -14, 5, 0, Math.PI * 2); c.fill();
    }
    c.restore(); c.restore();
  });
}

export function createBalloonBoyCard() {
  return createCharacterCard(1.55, 2.25, (c, state, t) => {
    c.save(); c.translate(256, 488 + Math.sin(t * 4.5) * 6);
    for (const s of [-1, 1]) {
      c.beginPath(); c.roundRect(s * 30 - 22, 68, 44, 146, 16); sf(c, '#1d4ed8', 9);
      c.beginPath(); c.roundRect(s * 30 - 28, 200, 62, 32, 12); sf(c, '#78350f', 8);
    }
    c.beginPath(); c.roundRect(-64, -68, 128, 152, 42); sf(c, '#2563eb', 10);
    c.fillStyle = '#dc2626'; c.fillRect(-58, -32, 116, 28); c.fillRect(-58, 22, 116, 28);
    c.beginPath(); c.roundRect(-64, -68, 128, 152, 42); sf(c, null, 10);
    for (const s of [-1, 1]) {
      c.save(); c.translate(s * 66, -34); c.rotate(s * 0.45);
      c.beginPath(); c.roundRect(-16, 0, 32, 92, 14); sf(c, '#dc2626', 8); c.restore();
    }
    // Stolen AA Battery!
    c.save(); c.translate(92, 10);
    c.beginPath(); c.roundRect(-22, -34, 44, 68, 8); sf(c, '#facc15', 7);
    c.fillStyle = '#141224'; c.fillRect(-18, 0, 36, 30); c.restore();

    c.save(); c.translate(0, -142);
    c.beginPath(); c.arc(0, 0, 66, 0, Math.PI * 2); sf(c, '#fed7aa', 10);
    c.beginPath(); c.arc(0, -14, 67, Math.PI, Math.PI * 2); c.closePath(); sf(c, '#dc2626', 9.5);
    const pw = 36 * Math.abs(Math.cos(t * 16)) + 8;
    c.beginPath(); c.roundRect(-pw, -92, pw * 2, 12, 5); sf(c, '#facc15', 6);
    c.fillStyle = '#ef4444'; c.beginPath(); c.arc(-38, 14, 14, 0, Math.PI * 2); c.fill(); c.beginPath(); c.arc(38, 14, 14, 0, Math.PI * 2); c.fill();
    for (const ex of [-22, 22]) {
      c.beginPath(); c.arc(ex, -6, 13, 0, Math.PI * 2); sf(c, '#ffffff', 5.5);
      c.fillStyle = '#3b82f6'; c.beginPath(); c.arc(ex, -6, 7, 0, Math.PI * 2); c.fill();
    }
    c.beginPath(); c.arc(0, 16, 26, 0.12, Math.PI - 0.12); sf(c, '#ffffff', 6.5);
    c.restore(); c.restore();
  });
}

export function createToyChicaCard() {
  return createCharacterCard(1.80, 2.70, (c, state, t) => {
    const stride = Math.sin(t * 10);
    c.save(); c.translate(256, 455 - Math.abs(Math.cos(t * 10)) * 12);
    for (const side of [-1, 1]) {
      c.save(); c.translate(side * 24, 68); c.rotate(side * stride * 0.55);
      c.beginPath(); c.roundRect(-20, 0, 40, 96, 16); sf(c, '#facc15', 8.5);
      c.translate(0, 92); c.rotate(Math.max(0, -side * stride * 0.6));
      c.beginPath(); c.roundRect(-14, 0, 28, 92, 12); sf(c, '#f97316', 8);
      c.beginPath(); c.roundRect(-34, 82, 54, 24, 10); sf(c, '#f97316', 8); c.restore();
    }
    c.beginPath(); c.roundRect(-54, 34, 108, 54, 20); sf(c, '#ec4899', 9);
    c.beginPath(); c.roundRect(-62, -84, 124, 134, 44); sf(c, '#facc15', 10);
    c.beginPath(); c.arc(0, -34, 48, 0, Math.PI); c.closePath(); sf(c, '#ffffff', 7.5);
    c.fillStyle = '#ec4899'; c.font = '900 15px "Liberation Sans", sans-serif'; c.textAlign = 'center';
    c.fillText("LET'S", 0, -10); c.fillText('PARTY!', 0, 6);
    for (const side of [-1, 1]) {
      c.save(); c.translate(side * 60, -48); c.rotate(side * 0.55 + Math.sin(t * 10 + side) * 0.22);
      c.beginPath(); c.roundRect(-18, 0, 36, 118, 16); sf(c, '#facc15', 8.5);
      c.beginPath(); c.arc(0, 124, 18, 0, Math.PI * 2); sf(c, '#facc15', 7.5); c.restore();
    }
    c.save(); c.translate(0, -152);
    for (const rot of [-0.35, 0, 0.35]) {
      c.save(); c.translate(0, -68); c.rotate(rot);
      c.beginPath(); c.ellipse(0, -18, 12, 24, 0, 0, Math.PI * 2); sf(c, '#facc15', 7); c.restore();
    }
    c.beginPath(); c.arc(0, 0, 68, 0, Math.PI * 2); sf(c, '#facc15', 10);
    c.fillStyle = '#f472b6'; c.beginPath(); c.arc(-44, 14, 15, 0, Math.PI * 2); c.fill(); c.beginPath(); c.arc(44, 14, 15, 0, Math.PI * 2); c.fill();
    for (const ex of [-24, 24]) {
      c.beginPath(); c.arc(ex, -14, 18, 0, Math.PI * 2); c.fillStyle = '#09060e'; c.fill();
      c.fillStyle = '#ffffff'; c.beginPath(); c.arc(ex - 4, -14, 5.5, 0, Math.PI * 2); c.fill();
    }
    c.beginPath(); c.ellipse(0, 26, 24, 20, 0, 0, Math.PI * 2); sf(c, '#0c0812', 7);
    c.restore(); c.restore();
  });
}

export function createPuppetCard() {
  return createCharacterCard(1.75, 2.75, (c, state, t) => {
    const angry = !!state.angry;
    c.save(); c.translate(256, 390 + Math.sin(t * 2.8) * 14);
    for (const side of [-1, 1]) {
      c.save(); c.translate(side * 24, 132); c.rotate(side * 0.08 + Math.sin(t * 2.5 + side) * 0.06);
      c.beginPath(); c.roundRect(-14, 0, 28, 195, 14); sf(c, '#120e1c', 8);
      c.fillStyle = '#f8fafc'; for (let y = 26; y < 175; y += 34) c.fillRect(-10, y, 20, 14); c.restore();
    }
    c.beginPath(); c.moveTo(-42, -52); c.quadraticCurveTo(-56, 56, -26, 142); c.lineTo(26, 142); c.quadraticCurveTo(56, 56, 42, -52); c.closePath();
    sf(c, '#120e1c', 9.5);
    for (const by of [-8, 36, 80]) { c.beginPath(); c.arc(0, by, 11, 0, Math.PI * 2); sf(c, '#f8fafc', 5); }
    for (const side of [-1, 1]) {
      c.save(); c.translate(side * 38, -28); c.rotate(side * (angry ? -1.05 : -0.45) + Math.sin(t * 3.0 + side) * 0.12);
      c.beginPath(); c.roundRect(0, -13, side * 145, 26, 13); sf(c, '#120e1c', 8);
      c.fillStyle = '#f8fafc'; for (let s = 1; s <= 4; s++) c.fillRect(side * (s * 28) - 6, -9, 12, 18);
      for (let f = -1; f <= 1; f++) { c.beginPath(); c.moveTo(side * 142, 0); c.lineTo(side * 176, f * 18); c.strokeStyle = INK; c.lineWidth = 8; c.lineCap = 'round'; c.stroke(); }
      c.restore();
    }
    c.save(); c.translate(0, -136); c.rotate(Math.sin(t * 2.0) * 0.07);
    c.beginPath(); c.ellipse(0, 0, 68, 84, 0, 0, Math.PI * 2); sf(c, '#ffffff', 10);
    c.fillStyle = '#7e22ce';
    for (const sx of [-28, 28]) {
      c.beginPath(); c.moveTo(sx - 8, 6); c.quadraticCurveTo(sx - 14, 38, sx - 3, 60); c.lineTo(sx + 9, 58); c.quadraticCurveTo(sx + 3, 34, sx + 8, 6); c.closePath(); c.fill();
    }
    for (const sx of [-28, 28]) {
      c.beginPath(); c.ellipse(sx, -14, 16, 20, 0, 0, Math.PI * 2); c.fillStyle = '#09060e'; c.fill();
      if (angry) { c.fillStyle = '#ffffff'; c.beginPath(); c.arc(sx, -14, 5.5, 0, Math.PI * 2); c.fill(); }
    }
    c.fillStyle = '#ef4444'; c.beginPath(); c.arc(-46, 16, 14, 0, Math.PI * 2); c.fill(); c.beginPath(); c.arc(46, 16, 14, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#dc2626'; c.lineWidth = 8.5; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-32, 34); c.quadraticCurveTo(0, 56, 32, 34); c.stroke();
    c.restore(); c.restore();
  });
}

export function createMangleCard() {
  return createCharacterCard(2.1, 2.1, (c, state, t) => {
    c.save(); c.translate(256, 256);
    for (const [jx, jy] of [[-165, -240], [-75, -245], [85, -245], [170, -238]]) {
      c.beginPath(); c.moveTo(0, 10); c.quadraticCurveTo(jx * 0.5, jy * 0.5 + Math.sin(t * 4) * 18, jx, jy);
      c.strokeStyle = INK; c.lineWidth = 26; c.lineCap = 'round'; c.stroke();
      c.strokeStyle = '#64748b'; c.lineWidth = 14; c.stroke();
    }
    c.save(); c.translate(0, 58); c.rotate(Math.PI + Math.sin(t * 2.4) * 0.14);
    for (const side of [-1, 1]) {
      c.beginPath(); c.moveTo(side * 28, -48); c.lineTo(side * 66, -112); c.lineTo(side * 60, -32); c.closePath(); sf(c, '#ffffff', 8.5);
      c.fillStyle = '#ec4899'; c.beginPath(); c.arc(side * 48, -72, 13, 0, Math.PI * 2); c.fill();
    }
    c.beginPath(); c.ellipse(0, 0, 68, 58, 0, 0, Math.PI * 2); sf(c, '#ffffff', 9.5);
    c.beginPath(); c.ellipse(0, 18, 42, 22, 0, 0, Math.PI * 2); sf(c, '#f472b6', 7);
    c.fillStyle = '#ef4444'; c.beginPath(); c.arc(-44, 14, 13, 0, Math.PI * 2); c.fill(); c.beginPath(); c.arc(44, 14, 13, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(-24, -14, 16, 0, Math.PI * 2); c.fillStyle = '#09060e'; c.fill();
    c.fillStyle = '#fde047'; c.beginPath(); c.arc(-24, -14, 6.5, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(24, -14, 16, 0, Math.PI * 2); c.fillStyle = '#09060e'; c.fill();
    c.restore(); c.restore();
  });
}

export function createBearCard(isGolden = false) {
  const main = isGolden ? '#eab308' : '#854d27';
  const muz = isGolden ? '#fde047' : '#c0824d';
  return createCharacterCard(2.15, 3.15, (c, state, t) => {
    c.save(); c.translate(256, 444 + Math.sin(t * 2.0) * 4);
    for (const s of [-1, 1]) {
      c.beginPath(); c.roundRect(s * 46 - 30, 84, 60, 188, 24); sf(c, main, 9.5);
      c.beginPath(); c.roundRect(s * 46 - 38, 260, 82, 38, 16); sf(c, main, 9);
    }
    c.beginPath(); c.roundRect(-88, -94, 176, 198, 52); sf(c, main, 10);
    c.beginPath(); c.ellipse(0, 16, 58, 72, 0, 0, Math.PI * 2); sf(c, muz, 7);
    c.beginPath(); c.moveTo(0, -64); c.lineTo(-36, -84); c.lineTo(-36, -44); c.closePath(); sf(c, '#141122', 7);
    c.beginPath(); c.moveTo(0, -64); c.lineTo(36, -84); c.lineTo(36, -44); c.closePath(); sf(c, '#141122', 7);
    for (const s of [-1, 1]) {
      c.save(); c.translate(s * 88, -56); c.rotate(s * 0.25);
      c.beginPath(); c.roundRect(-24, 0, 48, 168, 20); sf(c, main, 9); c.restore();
    }
    c.save(); c.translate(0, -184); if (isGolden) c.rotate(0.14);
    for (const sx of [-68, 68]) {
      c.beginPath(); c.arc(sx, -66, 28, 0, Math.PI * 2); sf(c, main, 9);
      c.beginPath(); c.arc(sx, -66, 14, 0, Math.PI * 2); c.fillStyle = '#181422'; c.fill();
    }
    c.beginPath(); c.ellipse(0, 0, 82, 74, 0, 0, Math.PI * 2); sf(c, main, 10);
    c.beginPath(); c.ellipse(0, 24, 56, 34, 0, 0, Math.PI * 2); sf(c, muz, 8);
    c.beginPath(); c.ellipse(0, 4, 22, 13, 0, 0, Math.PI * 2); sf(c, '#141122', 6);
    c.beginPath(); c.roundRect(-34, -124, 68, 46, 8); sf(c, '#141122', 8);
    c.beginPath(); c.roundRect(-50, -82, 100, 14, 6); sf(c, '#141122', 8);
    for (const sx of [-30, 30]) {
      c.beginPath(); c.arc(sx, -22, 18, 0, Math.PI * 2); c.fillStyle = '#08060e'; c.fill();
      if (!isGolden || Math.sin(t * 8) > 0.15) {
        c.fillStyle = '#ffffff'; c.beginPath(); c.arc(sx, -22, 5.5, 0, Math.PI * 2); c.fill();
      }
    }
    c.restore(); c.restore();
  });
}

// ============================================================================
// FLOATING 3D STORY COUNTER BADGE (Supports heart, bolt, clock, calendar, coin!)
// ============================================================================
export function createCounterBadgeV3() {
  const cv = document.createElement('canvas');
  cv.width = 280; cv.height = 112;
  const ctx = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  spr.scale.set(0.95, 0.38, 1);
  spr.renderOrder = 60;

  let last = '';
  spr.userData.setValue = function (val, icon = 'heart', t = 0, danger = false) {
    const p = 1 + 0.05 * Math.sin(t * (danger ? 12 : 4.5));
    spr.scale.set(0.95 * p, 0.38 * p, 1);
    const key = `${val}_${icon}_${danger}`;
    if (key === last) return;
    last = key;
    ctx.clearRect(0, 0, 280, 112);
    ctx.beginPath(); ctx.roundRect(14, 14, 252, 84, 42);
    ctx.fillStyle = danger ? '#4a0b15' : '#18122b'; ctx.fill();
    ctx.strokeStyle = danger ? '#ff4d62' : '#22144a'; ctx.lineWidth = 8; ctx.stroke();

    // Crisp vector icon on left
    ctx.save(); ctx.translate(68, 58);
    if (icon === 'bolt') {
      ctx.beginPath(); ctx.moveTo(6, -24); ctx.lineTo(-14, 4); ctx.lineTo(2, 4); ctx.lineTo(-6, 26); ctx.lineTo(16, -4); ctx.lineTo(0, -4); ctx.closePath();
      ctx.fillStyle = '#facc15'; ctx.fill(); ctx.strokeStyle = '#18122b'; ctx.lineWidth = 3; ctx.stroke();
    } else if (icon === 'clock') {
      ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.fillStyle = '#38bdf8'; ctx.fill(); ctx.strokeStyle = '#18122b'; ctx.lineWidth = 4; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(0, 0); ctx.lineTo(10, 4); ctx.stroke();
    } else if (icon === 'coin') {
      ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.fillStyle = '#facc15'; ctx.fill(); ctx.strokeStyle = '#713f12'; ctx.lineWidth = 4; ctx.stroke();
      ctx.fillStyle = '#713f12'; ctx.font = '900 26px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('$', 0, 2);
    } else {
      ctx.scale(1.65, 1.65); ctx.beginPath();
      ctx.moveTo(0, 9); ctx.bezierCurveTo(-15, -2, -14, -14, -5, -14); ctx.bezierCurveTo(-1, -14, 0, -9, 0, -7);
      ctx.bezierCurveTo(0, -9, 1, -14, 5, -14); ctx.bezierCurveTo(14, -14, 15, -2, 0, 9); ctx.closePath();
      ctx.fillStyle = '#ff304f'; ctx.fill(); ctx.strokeStyle = '#18122b'; ctx.lineWidth = 2.5; ctx.stroke();
    }
    ctx.restore();

    ctx.font = '900 44px "Liberation Sans", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = danger ? '#ff6b7c' : '#ffffff';
    ctx.fillText(String(val), 174, 58);
    tex.needsUpdate = true;
  };
  return spr;
}
