/**
 * FNAF What If Studio — V4 Smooth Animated 2.5D Illustrated TOI-Histoire Character Library
 * Upgrades over V3:
 *   - Smooth squash-and-stretch cartoon breathing, bounce, head tilts, and eye blinks.
 *   - Audio-driven mouth talking animation + gesturing arms when `speaking: true`.
 *   - 10 expressive Night Guard poses (never forces Freddy mask unless explicitly requested!).
 *   - 7 moods (cool, smug, nervous, panic, determined, shocked, happy) + 7 props (incl. glowing watch & battery).
 *   - All 9 FNAF animatronics support `action`: lurk | stalk | lunge | frozen | slumped | peek_vent | friendly.
 *   - Frozen animatronics lock mid-motion with crisp icy-cyan frost rim & crystal sparkles!
 */

import * as THREE from '/three/three.module.js';

export const INK = '#201246';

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
  if (grip) {
    c.beginPath(); c.roundRect(-18, -16, 36, 32, 13);
    sf(c, '#ffffff', 7.5);
    c.fillStyle = 'rgba(155, 152, 224, 0.28)';
    c.beginPath(); c.roundRect(-14, 2, 28, 12, 6); c.fill();
    c.strokeStyle = INK; c.lineWidth = 4.5;
    c.beginPath(); c.moveTo(-4, -13); c.lineTo(-4, 13); c.stroke();
    c.beginPath(); c.moveTo(8, -13); c.lineTo(8, 13); c.stroke();
  } else {
    // Plump, rounded TOI-Histoire cartoon mitten/4-finger gloved hand (zero spiky sticks!)
    c.beginPath();
    c.arc(0, 2, 16, 0, Math.PI * 2);
    sf(c, '#ffffff', 7);
    const fingers = [
      [-15, -3, 7, 11, -0.55],
      [-7, -15, 6.5, 12, -0.18],
      [4, -17, 6.5, 12.5, 0.08],
      [14, -11, 6, 11, 0.38],
    ];
    for (const [fx, fy, rx, ry, ang] of fingers) {
      c.save(); c.translate(fx, fy); c.rotate(ang);
      c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      sf(c, '#ffffff', 6.5);
      c.restore();
    }
    // Smooth palm fill + subtle cool lavender cel shade
    c.beginPath(); c.arc(0, 3, 14.5, 0, Math.PI * 2); c.fillStyle = '#ffffff'; c.fill();
    c.fillStyle = 'rgba(155, 152, 224, 0.26)';
    c.beginPath(); c.arc(3, 7, 10, 0, Math.PI * 2); c.fill();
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

function drawIceOverlay(c, w = 512, h = 768) {
  c.save();
  c.globalCompositeOperation = 'source-atop';
  const g = c.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, 'rgba(56, 189, 248, 0.36)');
  g.addColorStop(0.5, 'rgba(186, 230, 253, 0.22)');
  g.addColorStop(1, 'rgba(14, 165, 233, 0.42)');
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  // Crisp diagonal ice sheen bands
  c.fillStyle = 'rgba(255, 255, 255, 0.22)';
  c.beginPath(); c.moveTo(110, 0); c.lineTo(175, 0); c.lineTo(35, h); c.lineTo(-30, h); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(310, 0); c.lineTo(345, 0); c.lineTo(205, h); c.lineTo(170, h); c.closePath(); c.fill();
  c.restore();
}

let _sharedShadowTex = null;
function getSoftShadowTexture() {
  if (_sharedShadowTex) return _sharedShadowTex;
  const scv = document.createElement('canvas');
  scv.width = 128; scv.height = 128;
  const sctx = scv.getContext('2d');
  const rg = sctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  rg.addColorStop(0, 'rgba(14, 8, 34, 0.56)');
  rg.addColorStop(0.55, 'rgba(14, 8, 34, 0.26)');
  rg.addColorStop(1, 'rgba(14, 8, 34, 0.0)');
  sctx.fillStyle = rg;
  sctx.fillRect(0, 0, 128, 128);
  _sharedShadowTex = new THREE.CanvasTexture(scv);
  return _sharedShadowTex;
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
    alphaTest: 0.45,
    transparent: false,
    roughness: 0.60,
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
    alphaTest: 0.45,
  });

  // Soft TOI-style ground contact shadow oval beneath every character!
  const shMat = new THREE.MeshBasicMaterial({
    map: getSoftShadowTexture(),
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const shMesh = new THREE.Mesh(new THREE.PlaneGeometry(widthWorld * 0.88, widthWorld * 0.52), shMat);
  shMesh.rotation.x = -Math.PI / 2;
  shMesh.position.y = 0.018;
  mesh.add(shMesh);
  mesh.userData.groundShadow = shMesh;

  mesh.userData.update = function (state, t) {
    ctx.clearRect(0, 0, 512, 768);
    const st = state || {};
    const frozen = st.action === 'frozen' || !!st.frozen;
    const effT = frozen ? (st.frozenT ?? 0.85) : (t || 0);
    drawFn(ctx, st, effT);
    if (frozen) drawIceOverlay(ctx, 512, 768);
    tex.needsUpdate = true;
  };
  mesh.userData.update({}, 0);
  return mesh;
}

// Smooth 2-bone shoulder -> elbow -> wrist arm renderer (true TOI puppet rig feel!)
function drawArticulatedArm(c, sx, sy, ex, ey, wx, wy, fillCol = '#1d6ff2', lw = 24) {
  c.save();
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(sx, sy);
  c.lineTo(ex, ey);
  c.lineTo(wx, wy);
  c.strokeStyle = INK;
  c.lineWidth = lw + 18;
  c.stroke();
  c.strokeStyle = fillCol;
  c.lineWidth = lw;
  c.stroke();
  c.restore();
}

// ============================================================================
// 1. NIGHT GUARD HERO ("YOU") — True TOI Cel-Shaded Head, Glossy Eyes & 10 Poses
// ============================================================================
function drawToiGlossyEye(c, x, y, rx, ry, halfLid = false, blink = false) {
  if (blink) {
    c.strokeStyle = INK; c.lineWidth = 7.5; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x - rx, y + 2); c.quadraticCurveTo(x, y + 6, x + rx, y + 2); c.stroke();
    return;
  }
  c.save();
  if (halfLid) {
    c.beginPath();
    c.rect(x - rx - 4, y - 2, rx * 2 + 8, ry + 12);
    c.clip();
  }
  // Signature TOI deep dark-indigo oval eye with subtle violet iris glow + glossy catchlight!
  c.fillStyle = '#1f1047';
  c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#4c2a85';
  c.beginPath(); c.ellipse(x, y + ry * 0.34, rx * 0.68, ry * 0.42, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#ffffff';
  c.beginPath(); c.arc(x - rx * 0.25, y - (halfLid ? -4 : ry * 0.28), Math.max(3.6, rx * 0.26), 0, Math.PI * 2); c.fill();
  c.restore();
  if (halfLid) {
    c.strokeStyle = INK; c.lineWidth = 6.5; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x - rx - 3, y - 2); c.lineTo(x + rx + 3, y - 2); c.stroke();
  }
}

function drawGuardHeadFront(c, mood, t, speaking = false, lookX = 0) {
  const talkOpen = speaking ? (0.35 + 0.65 * Math.abs(Math.sin(t * 15.5))) : 0;
  // Smooth 3/4 face tracking across spherical head (authentic TOI dialogue feel!)
  const fx = Math.max(-14, Math.min(14, lookX * 14));

  // Crisp white TOI cartoon head with soft cool-lavender cel-shading crescent
  c.beginPath(); c.arc(0, 0, 78, 0, Math.PI * 2); sf(c, '#ffffff', 10);
  c.save();
  c.beginPath(); c.arc(0, 0, 73, 0, Math.PI * 2); c.clip();
  c.fillStyle = 'rgba(155, 152, 224, 0.30)';
  c.beginPath(); c.arc(36 - fx * 0.4, 22, 66, 0, Math.PI * 2); c.fill();
  // Warm subtle TOI rose cheek blush on expressive moods
  if (mood === 'happy' || mood === 'cool' || mood === 'nervous' || mood === 'shocked') {
    c.fillStyle = 'rgba(244, 114, 182, 0.22)';
    c.beginPath(); c.ellipse(-36 + fx, 16, 16, 9, 0, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.ellipse(38 + fx, 16, 16, 9, 0, 0, Math.PI * 2); c.fill();
  }
  c.restore();

  const blink = (Math.sin(t * 1.55) > 0.968) && mood !== 'panic' && mood !== 'shocked';
  const lx = -25 + fx;
  const rx = 27 + fx;

  if (mood === 'panic' || mood === 'shocked') {
    for (const ex of [lx, rx]) {
      c.beginPath(); c.ellipse(ex, -4, 19, 24, 0, 0, Math.PI * 2); sf(c, '#ffffff', 7);
      const jit = mood === 'panic' ? Math.sin(t * 36) * 2.2 : 0;
      c.fillStyle = INK; c.beginPath(); c.arc(ex + jit, -4, 6.2, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#ffffff'; c.beginPath(); c.arc(ex + jit - 2, -6, 2.2, 0, Math.PI * 2); c.fill();
    }
    c.strokeStyle = INK; c.lineWidth = 8.5; c.lineCap = 'round';
    c.beginPath(); c.moveTo(lx - 20, -39); c.lineTo(lx + 15, -28); c.stroke();
    c.beginPath(); c.moveTo(rx - 15, -28); c.lineTo(rx + 20, -39); c.stroke();
    const mh = mood === 'shocked' ? 23 : (18 + talkOpen * 8);
    c.save();
    c.beginPath(); c.ellipse(fx + 1, 34, 18, mh, 0, 0, Math.PI * 2); sf(c, '#4c0d19', 7);
    c.clip();
    c.fillStyle = '#ffffff'; c.fillRect(fx - 16, 34 - mh, 34, 8);
    c.fillStyle = '#fb7185'; c.beginPath(); c.ellipse(fx + 1, 34 + mh * 0.55, 11, 7, 0, 0, Math.PI * 2); c.fill();
    c.restore();
    // Animated flying sweat drop
    const swY = ((t * 48) % 24);
    c.beginPath(); c.moveTo(-63, -24 + swY * 0.3);
    c.quadraticCurveTo(-76, -2 + swY * 0.3, -63, 10 + swY * 0.3);
    c.quadraticCurveTo(-50, -2 + swY * 0.3, -63, -24 + swY * 0.3);
    sf(c, '#38bdf8', 5);
  } else if (mood === 'nervous') {
    for (const ex of [lx, rx]) drawToiGlossyEye(c, ex, -3, 13.5, 18.5, false, blink);
    c.strokeStyle = INK; c.lineWidth = 8; c.lineCap = 'round';
    c.beginPath(); c.moveTo(lx - 18, -24); c.lineTo(lx + 14, -34); c.stroke();
    c.beginPath(); c.moveTo(rx - 14, -34); c.lineTo(rx + 18, -24); c.stroke();
    if (talkOpen > 0.25) {
      c.beginPath(); c.ellipse(fx + 1, 33, 12, 5 + talkOpen * 7, 0, 0, Math.PI * 2); sf(c, '#4c0d19', 6.5);
    } else {
      c.beginPath(); c.moveTo(fx - 18, 32); c.quadraticCurveTo(fx - 8, 25, fx + 1, 32); c.quadraticCurveTo(fx + 10, 39, fx + 20, 30);
      c.strokeStyle = INK; c.lineWidth = 7; c.stroke();
    }
    c.beginPath(); c.moveTo(64, -22); c.quadraticCurveTo(76, 0, 64, 10); c.quadraticCurveTo(52, 0, 64, -22); sf(c, '#38bdf8', 4.5);
  } else if (mood === 'determined') {
    for (const ex of [lx, rx]) drawToiGlossyEye(c, ex, -2, 13.5, 18, false, blink);
    c.strokeStyle = INK; c.lineWidth = 8.5; c.lineCap = 'round';
    c.beginPath(); c.moveTo(lx - 20, -34); c.lineTo(lx + 16, -21); c.stroke();
    c.beginPath(); c.moveTo(rx - 16, -21); c.lineTo(rx + 20, -34); c.stroke();
    if (talkOpen > 0.2) {
      c.beginPath(); c.ellipse(fx + 1, 32, 15, 6 + talkOpen * 8, 0, 0, Math.PI * 2); sf(c, '#4c0d19', 6.5);
    } else {
      c.lineWidth = 7.5; c.beginPath(); c.moveTo(fx - 17, 30); c.lineTo(fx + 21, 27); c.stroke();
    }
  } else if (mood === 'happy') {
    for (const ex of [lx, rx]) drawToiGlossyEye(c, ex, -3, 14.5, 19.5, false, blink);
    c.strokeStyle = INK; c.lineWidth = 8; c.lineCap = 'round';
    c.beginPath(); c.moveTo(lx - 18, -30); c.quadraticCurveTo(lx, -37, lx + 16, -30); c.stroke();
    c.beginPath(); c.moveTo(rx - 16, -30); c.quadraticCurveTo(rx, -37, rx + 18, -30); c.stroke();
    c.beginPath(); c.arc(fx + 1, 18, 22, 0.10, Math.PI - 0.10); c.closePath(); sf(c, '#4c0d19', 6.5);
    c.fillStyle = '#fb7185'; c.beginPath(); c.ellipse(fx + 1, 34, 12, 6, 0, 0, Math.PI * 2); c.fill();
  } else {
    // 'cool' or 'smug' (signature TOI Histoire glossy half-lidded indigo eyes!)
    for (const ex of [lx, rx]) drawToiGlossyEye(c, ex, -3, 14, 18, true, blink);
    c.strokeStyle = INK; c.lineWidth = 8; c.lineCap = 'round';
    if (mood === 'smug') {
      c.beginPath(); c.moveTo(lx - 18, -24); c.lineTo(lx + 15, -20); c.stroke();
      c.beginPath(); c.moveTo(rx - 14, -27); c.quadraticCurveTo(rx + 4, -39, rx + 21, -26); c.stroke();
    } else {
      c.beginPath(); c.moveTo(lx - 18, -26); c.lineTo(lx + 14, -25); c.stroke();
      c.beginPath(); c.moveTo(rx - 14, -26); c.quadraticCurveTo(rx + 2, -33, rx + 19, -24); c.stroke();
    }
    if (talkOpen > 0.25) {
      c.beginPath(); c.ellipse(fx + 3, 30, 14, 5 + talkOpen * 8, -0.06, 0, Math.PI * 2); sf(c, '#4c0d19', 6.5);
    } else {
      c.beginPath(); c.moveTo(fx - 13, 29); c.quadraticCurveTo(fx + 9, 37, fx + 26, 21); c.stroke();
    }
  }

  // Iconic Security Guard Cap with soft TOI cel-shaded top sheen!
  c.beginPath(); c.arc(0, -20, 79, Math.PI * 1.04, Math.PI * 1.96); c.closePath(); sf(c, '#1e3a8a', 10);
  c.save();
  c.beginPath(); c.arc(0, -20, 74, Math.PI * 1.04, Math.PI * 1.96); c.closePath(); c.clip();
  c.fillStyle = 'rgba(96, 165, 250, 0.26)';
  c.beginPath(); c.ellipse(-22, -62, 42, 24, -0.25, 0, Math.PI * 2); c.fill();
  c.restore();
  c.beginPath(); c.ellipse(16 + fx * 0.4, -33, 66, 14, 0.04, 0, Math.PI * 2); sf(c, '#142459', 8);
  c.beginPath(); c.arc(fx * 0.35, -58, 11, 0, Math.PI * 2); sf(c, '#facc15', 5);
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

function drawGuardProp(c, holding, x, y, t) {
  c.save(); c.translate(x, y);
  if (holding === 'coffee') {
    c.beginPath(); c.roundRect(-22, -26, 44, 52, 9); sf(c, '#f8fafc', 7.5);
    c.strokeStyle = INK; c.lineWidth = 7; c.beginPath(); c.arc(22, 0, 13, -Math.PI * 0.45, Math.PI * 0.45); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.78)'; c.lineWidth = 4.5;
    for (const sx of [-9, 6]) { c.beginPath(); c.moveTo(sx, -32); c.quadraticCurveTo(sx + Math.sin(t * 4.5 + sx) * 8, -50, sx - 3, -68); c.stroke(); }
  } else if (holding === 'tablet') {
    c.beginPath(); c.roundRect(-42, -32, 84, 64, 10); sf(c, '#1e293b', 7.5);
    c.fillStyle = '#0ea5e9'; c.fillRect(-34, -24, 68, 46);
    c.fillStyle = '#e0f2fe'; c.fillRect(-28, -18, 22, 8);
    c.fillStyle = '#ef4444'; c.beginPath(); c.arc(22, -14, 5, 0, Math.PI * 2); c.fill();
  } else if (holding === 'flashlight') {
    c.beginPath(); c.roundRect(-14, -15, 58, 30, 8); sf(c, '#334155', 7);
    c.beginPath(); c.roundRect(40, -21, 18, 42, 6); sf(c, '#facc15', 6.5);
  } else if (holding === 'screwdriver') {
    c.beginPath(); c.roundRect(-8, -11, 40, 22, 8); sf(c, '#ef4444', 6.5);
    c.beginPath(); c.rect(32, -4, 56, 8); sf(c, '#cbd5e1', 5);
  } else if (holding === 'watch') {
    const glow = 0.65 + 0.35 * Math.sin(t * 10);
    c.fillStyle = `rgba(56, 189, 248, ${0.42 * glow})`; c.beginPath(); c.arc(0, 0, 44, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.roundRect(-16, -34, 32, 68, 8); sf(c, '#1e293b', 6);
    c.beginPath(); c.arc(0, 0, 26, 0, Math.PI * 2); sf(c, '#0ea5e9', 7);
    c.fillStyle = '#e0f2fe'; c.beginPath(); c.arc(0, 0, 18, 0, Math.PI * 2); c.fill();
    c.strokeStyle = INK; c.lineWidth = 4.5; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -12); c.moveTo(0, 0); c.lineTo(9, 4); c.stroke();
  } else if (holding === 'battery') {
    c.beginPath(); c.roundRect(-18, -28, 36, 56, 7); sf(c, '#facc15', 6.5);
    c.fillStyle = '#141224'; c.fillRect(-14, 0, 28, 24);
    c.beginPath(); c.roundRect(-8, -36, 16, 8, 3); sf(c, '#cbd5e1', 4.5);
  } else if (holding === 'pizza_box') {
    for (let i = 0; i < 3; i++) {
      const py = 12 - i * 18;
      c.beginPath(); c.roundRect(-48, py - 10, 96, 18, 4); sf(c, '#fde68a', 6);
      c.fillStyle = '#dc2626'; c.fillRect(-38, py - 5, 76, 8);
    }
  } else if (holding === 'wrench') {
    c.beginPath(); c.roundRect(-10, -8, 72, 16, 7); sf(c, '#94a3b8', 6);
    c.beginPath(); c.arc(64, 0, 20, 0.55, Math.PI * 2 - 0.55); c.lineTo(54, 0); c.closePath(); sf(c, '#cbd5e1', 6);
  } else if (holding === 'duct_tape') {
    c.beginPath(); c.arc(0, 0, 28, 0, Math.PI * 2); sf(c, '#94a3b8', 7);
    c.beginPath(); c.arc(0, 0, 12, 0, Math.PI * 2); sf(c, '#475569', 5.5);
  } else if (holding === 'keycard') {
    c.beginPath(); c.roundRect(-30, -20, 60, 40, 6); sf(c, '#f8fafc', 6);
    c.fillStyle = '#0ea5e9'; c.fillRect(-26, -12, 52, 12);
    c.fillStyle = '#facc15'; c.fillRect(-20, 6, 18, 8);
  } else if (holding === 'crowbar') {
    c.beginPath(); c.moveTo(-12, 26); c.lineTo(54, -26); c.quadraticCurveTo(72, -38, 80, -18);
    c.strokeStyle = INK; c.lineWidth = 22; c.lineCap = 'round'; c.stroke();
    c.strokeStyle = '#dc2626'; c.lineWidth = 10; c.stroke();
  } else if (holding === 'freddy_mask_hand') {
    c.save(); c.scale(0.45, 0.45);
    drawFreddyMaskIllustration(c);
    c.restore();
  }
  c.restore();
}

function drawGuardTorso(c, w = 132, h = 168) {
  c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, [44, 44, 24, 24]); sf(c, '#1d6ff2', 10);
  c.fillStyle = 'rgba(18, 36, 110, 0.25)'; c.beginPath(); c.roundRect(w * 0.12, -h / 2 + 10, w * 0.34, h - 20, 18); c.fill();
  c.beginPath(); c.moveTo(-28, -h / 2 + 2); c.lineTo(0, -h / 2 + 40); c.lineTo(28, -h / 2 + 2); c.closePath(); sf(c, '#f8fafc', 7);
  c.beginPath(); c.moveTo(-9, -h / 2 + 28); c.lineTo(9, -h / 2 + 28); c.lineTo(13, 18); c.lineTo(0, 36); c.lineTo(-13, 18); c.closePath(); sf(c, '#18142e', 6.5);
  c.beginPath(); c.arc(36, -24, 14, 0, Math.PI * 2); sf(c, '#facc15', 5.5);
  c.beginPath(); c.roundRect(-50, -6, 30, 24, 6); sf(c, '#185cd6', 5.5);
  c.beginPath(); c.roundRect(-w / 2, h / 2 - 30, w, 24, 6); sf(c, '#18142e', 7.5);
  c.beginPath(); c.roundRect(-16, h / 2 - 34, 32, 30, 6); sf(c, '#facc15', 6);
}

export function createGuardCard() {
  return createCharacterCard(1.75, 2.62, (c, state, t) => {
    const pose = state.pose || 'stand_idle';
    const mood = state.mood || 'cool';
    const maskOn = !!state.maskOn || pose === 'sit_mask';
    const holding = state.holding || 'none';
    const speaking = !!state.speaking;
    const lookX = state.lookX ?? 0;

    // Smooth volume-preserving cartoon squash & stretch
    const breatheSin = Math.sin(t * 3.4);
    const sqY = 1 + breatheSin * 0.018;
    const sqX = 1 - breatheSin * 0.014;
    const breathe = breatheSin * 4.5;
    const headBob = Math.sin(t * (speaking ? 8.5 : 2.6)) * (speaking ? 0.045 : 0.025);

    c.save();
    if (pose === 'sprint_profile' || pose === 'walk_profile') {
      const sprint = pose === 'sprint_profile';
      const spd = sprint ? 14 : 7.2;
      const amp = sprint ? 0.82 : 0.44;
      const stride = Math.sin(t * spd);
      const bob = Math.abs(Math.cos(t * spd)) * (sprint ? 20 : 9);
      c.translate(256, 468 - bob);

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
      c.save(); c.rotate(sprint ? 0.26 : 0.08);
      c.beginPath(); c.roundRect(-56, -86, 112, 152, [44, 44, 24, 24]); sf(c, '#1d6ff2', 10);
      c.fillStyle = 'rgba(18, 36, 110, 0.28)'; c.beginPath(); c.roundRect(-50, -76, 36, 134, 18); c.fill();
      c.beginPath(); c.roundRect(-56, 36, 112, 22, 6); sf(c, '#18142e', 7);
      c.beginPath(); c.roundRect(14, 34, 28, 26, 5); sf(c, '#facc15', 6);
      c.beginPath(); c.arc(28, -26, 13, 0, Math.PI * 2); sf(c, '#facc15', 5.5);

      c.save(); c.translate(16, -152); c.rotate(-0.12 + headBob * 0.6);
      c.beginPath(); c.arc(0, 0, 74, 0, Math.PI * 2); sf(c, '#ffffff', 10);
      c.fillStyle = 'rgba(165, 160, 225, 0.26)'; c.beginPath(); c.arc(-26, 14, 52, 0, Math.PI * 2); c.fill();
      c.fillStyle = INK; c.beginPath(); c.ellipse(46, -4, 11, mood === 'panic' ? 16 : 13, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#ffffff'; c.beginPath(); c.arc(49, -8, 3.8, 0, Math.PI * 2); c.fill();
      c.strokeStyle = INK; c.lineWidth = 8; c.lineCap = 'round';
      c.beginPath(); c.moveTo(26, -28); c.lineTo(60, mood === 'panic' ? -34 : -18); c.stroke();
      c.lineWidth = 6.5;
      if (mood === 'panic') {
        c.beginPath(); c.ellipse(52, 28, 12, 16, 0, 0, Math.PI * 2); sf(c, '#4c0d19', 6);
      } else {
        c.beginPath(); c.moveTo(36, 28); c.quadraticCurveTo(54, 32, 64, 22); c.stroke();
      }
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

      // Front arm holding flashlight/prop forward!
      c.save(); c.translate(16, -42); c.rotate((sprint ? -1.25 : -0.55) + stride * (sprint ? 0.12 : 0.35));
      c.beginPath(); c.roundRect(-18, 0, 36, 106, 18); sf(c, '#1d6ff2', 9);
      if (holding !== 'none') {
        c.save(); c.translate(0, 112); c.rotate(sprint ? 1.25 : 0.55);
        drawGuardProp(c, holding, 0, 0, t); c.restore();
      }
      drawToiHand(c, 0, 108, 0.95, 0, holding !== 'none'); c.restore();

    } else if (pose === 'sit_chair' || pose === 'sit_mask' || pose === 'sit_mask_coffee') {
      c.translate(256, 474 + breathe);
      c.scale(sqX, sqY);
      for (const side of [-1, 1]) {
        c.save(); c.translate(side * 28, 72);
        c.beginPath(); c.roundRect(-22, -16, 102, 46, 20); sf(c, side < 0 ? '#16224a' : '#1e2d5c', 9);
        c.beginPath(); c.roundRect(52, 8, 42, 148, 18); sf(c, side < 0 ? '#16224a' : '#1e2d5c', 9);
        drawToiSneaker(c, 80, 158, 1, 0); c.restore();
      }
      drawGuardTorso(c, 128, 168);
      // Left resting/gesturing arm
      const lGest = speaking ? Math.sin(t * 7.5) * 14 : 0;
      c.beginPath(); c.moveTo(-54, -46); c.quadraticCurveTo(-86, 18, -42, 56 - lGest);
      c.strokeStyle = INK; c.lineWidth = 42; c.lineCap = 'round'; c.stroke();
      c.strokeStyle = '#1652c0'; c.lineWidth = 24; c.stroke();
      drawToiHand(c, -36, 58 - lGest, 0.95, 0.3, false);

      c.save(); c.translate(4, -158); c.rotate(headBob);
      if (maskOn) drawFreddyMaskIllustration(c);
      else drawGuardHeadFront(c, mood, t, speaking, lookX);
      c.restore();

      // Right arm holding coffee/tablet/watch/flashlight
      const rLift = Math.sin(t * 3.8) * 6;
      c.beginPath(); c.moveTo(56, -42); c.quadraticCurveTo(108, 12, 84, -48 + rLift);
      c.strokeStyle = INK; c.lineWidth = 42; c.lineCap = 'round'; c.stroke();
      c.strokeStyle = '#1d6ff2'; c.lineWidth = 24; c.stroke();
      if (holding !== 'none') drawGuardProp(c, holding, 94, -64 + rLift, t);
      drawToiHand(c, 78, -56 + rLift, 0.95, -0.3, holding !== 'none');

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
      c.save(); c.translate(14, -148); c.rotate(-0.10 + headBob * 0.5);
      drawGuardHeadFront(c, mood, t, speaking, 0.6);
      c.restore(); c.restore();
      c.save(); c.translate(22, -32); c.rotate(Math.sin(t * 11) * 0.16);
      c.beginPath(); c.moveTo(0, 0); c.lineTo(96, 12);
      c.strokeStyle = INK; c.lineWidth = 40; c.lineCap = 'round'; c.stroke();
      c.strokeStyle = '#1d6ff2'; c.lineWidth = 22; c.stroke();
      drawGuardProp(c, holding === 'none' ? 'screwdriver' : holding, 108, 14, t);
      drawToiHand(c, 98, 12, 0.95, 0.1, true);
      // Tiny golden repair sparks!
      if (Math.sin(t * 18) > 0.2) {
        c.fillStyle = '#fde047';
        for (const [sx, sy] of [[168, 4], [180, 22], [174, -8]]) {
          c.beginPath(); c.arc(sx + Math.sin(t * 25 + sx) * 6, sy + Math.cos(t * 25) * 6, 5, 0, Math.PI * 2); c.fill();
        }
      }
      c.restore();

    } else if (pose === 'panic_dodge') {
      // Grounded, braced TOI startled/defensive stance (both sneakers planted solidly — ZERO jitter/floating!)
      const sway = Math.sin(t * 3.8) * 3.5;
      c.translate(256 + sway * 0.4, 456 + breathe * 0.7);
      // Wide braced legs planted cleanly on floor
      for (const side of [-1, 1]) {
        c.save(); c.translate(side * 40, 68); c.rotate(side * 0.08);
        c.beginPath(); c.roundRect(-24, 0, 48, 192, 18); sf(c, '#1e2d5c', 9.5);
        drawToiSneaker(c, side * 8, 194, side > 0 ? 1 : -1, 0); c.restore();
      }
      // Subtle braced lean-back on torso only (feet stay grounded!)
      c.save(); c.rotate(-0.06 + Math.sin(t * 3.2) * 0.015);
      drawGuardTorso(c, 134, 170);
      // Smooth 2-bone articulated bent-elbow defensive hands raised near shoulders
      const handLift = Math.sin(t * 4.5) * 6;
      drawArticulatedArm(c, -62, -46, -112, -16, -98, -74 + handLift, '#1d6ff2', 24);
      drawToiHand(c, -98, -82 + handLift, 0.96, -0.22, false);
      drawArticulatedArm(c, 62, -46, 114, -14, 102, -74 - handLift * 0.6, '#1d6ff2', 24);
      if (holding !== 'none') drawGuardProp(c, holding, 114, -82 - handLift * 0.6, t);
      drawToiHand(c, 102, -82 - handLift * 0.6, 0.96, 0.22, holding !== 'none');
      c.save(); c.translate(0, -160); c.rotate(0.05 + headBob * 0.6);
      if (maskOn) drawFreddyMaskIllustration(c);
      else drawGuardHeadFront(c, mood === 'cool' ? 'panic' : mood, t, speaking, lookX);
      c.restore();
      c.restore();

    } else if (pose === 'point_smug') {
      // Confident TOI pose pointing / tapping glowing watch / showing off!
      c.translate(256, 448 + breathe);
      c.scale(sqX, sqY);
      for (const side of [-1, 1]) {
        c.save(); c.translate(side * 34, 72);
        c.beginPath(); c.roundRect(-24, 0, 48, 198, 18); sf(c, '#1e2d5c', 9.5);
        drawToiSneaker(c, side * 6, 200, side > 0 ? 1 : -1, 0); c.restore();
      }
      drawGuardTorso(c, 134, 170);
      // Left hand relaxed on hip (2-bone elbow)
      drawArticulatedArm(c, -64, -48, -112, 2, -68, 46, '#1652c0', 24);
      drawToiHand(c, -66, 48, 0.92, 0.3, true);
      // Right arm smoothly gesturing or holding watch/prop
      const ptY = -54 + Math.sin(t * 4.2) * 7;
      drawArticulatedArm(c, 64, -48, 108, -14, 134, ptY, '#1d6ff2', 24);
      if (holding !== 'none') drawGuardProp(c, holding, 144, ptY - 6, t);
      drawToiHand(c, 134, ptY, 0.98, 0.1, holding !== 'none');
      c.save(); c.translate(0, -162); c.rotate(headBob);
      if (maskOn) drawFreddyMaskIllustration(c);
      else drawGuardHeadFront(c, mood === 'cool' ? 'smug' : mood, t, speaking, lookX);
      c.restore();

    } else if (pose === 'peek_corner') {
      // Crouched stealthy peek pose
      c.translate(256, 488 + breathe * 0.6);
      c.rotate(0.10);
      for (const side of [-1, 1]) {
        c.save(); c.translate(side * 34, 58); c.rotate(-0.16);
        c.beginPath(); c.roundRect(-24, 0, 48, 168, 18); sf(c, '#1e2d5c', 9.5);
        drawToiSneaker(c, side * 6, 170, 1, 0.12); c.restore();
      }
      drawGuardTorso(c, 128, 154);
      drawArticulatedArm(c, -56, -34, -84, 16, -66, 56, '#1652c0', 22);
      drawToiHand(c, -66, 58, 0.90, 0.2, false);
      drawArticulatedArm(c, 58, -32, 96, -10, 128, -22, '#1d6ff2', 22);
      drawGuardProp(c, holding === 'none' ? 'flashlight' : holding, 136, -24, t);
      drawToiHand(c, 124, -22, 0.95, 0, true);
      c.save(); c.translate(10, -150); c.rotate(-0.08 + headBob);
      drawGuardHeadFront(c, mood === 'cool' ? 'nervous' : mood, t, speaking, 0.8);
      c.restore();

    } else if (pose === 'celebrate_arms_up') {
      const jump = Math.abs(Math.sin(t * 5.2)) * 20;
      c.translate(256, 446 - jump);
      for (const side of [-1, 1]) {
        c.save(); c.translate(side * 34, 72); c.rotate(side * Math.sin(t * 5.2) * 0.08);
        c.beginPath(); c.roundRect(-24, 0, 48, 198, 18); sf(c, '#1e2d5c', 9.5);
        drawToiSneaker(c, side * 6, 200, side > 0 ? 1 : -1, 0); c.restore();
      }
      drawGuardTorso(c, 134, 170);
      for (const s of [-1, 1]) {
        const wave = Math.sin(t * 6.5 + s) * 10;
        drawArticulatedArm(c, s * 62, -48, s * 108, -92, s * 102 + wave, -152, '#1d6ff2', 24);
        drawToiHand(c, s * 102 + wave, -158, 0.98, s * 0.18, false);
      }
      c.save(); c.translate(0, -162); c.rotate(headBob);
      drawGuardHeadFront(c, 'happy', t, speaking, 0);
      c.restore();

    } else {
      // STAND_IDLE (Natural, grounded TOI stance with smooth 2-bone elbow gestures & prop holding!)
      c.translate(256, 448 + breathe * 0.7);
      c.scale(sqX, sqY);
      for (const side of [-1, 1]) {
        c.save(); c.translate(side * 34, 72);
        c.beginPath(); c.roundRect(-24, 0, 48, 200, 18); sf(c, '#1e2d5c', 9.5);
        c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.moveTo(-14, 102); c.lineTo(14, 102); c.stroke();
        drawToiSneaker(c, side * 6, 202, side > 0 ? 1 : -1, 0); c.restore();
      }
      drawGuardTorso(c, 136, 172);

      // Left arm: smooth 2-bone articulated speaking gesture or relaxed at hip
      const gestL = speaking ? Math.sin(t * 5.2) * 22 : Math.sin(t * 2.0) * 4;
      const lEx = speaking ? -106 : -96;
      const lEy = speaking ? 4 - gestL * 0.35 : 14;
      const lWx = speaking ? -82 : -76;
      const lWy = speaking ? 38 - gestL : 66;
      drawArticulatedArm(c, -64, -48, lEx, lEy, lWx, lWy, '#1652c0', 24);
      if (holding === 'coffee') drawGuardProp(c, 'coffee', lWx - 4, lWy - 12, t);
      drawToiHand(c, lWx, lWy, 0.94, 0.18, holding === 'coffee');

      // Right arm: smooth 2-bone articulated hold or expressive TOI gesture
      const gestR = speaking ? Math.cos(t * 4.8) * 16 : Math.sin(t * 2.3) * 5;
      if (holding !== 'none' && holding !== 'coffee') {
        const rWy = -36 + gestR * 0.5;
        drawArticulatedArm(c, 64, -48, 106, -4, 126, rWy, '#1d6ff2', 24);
        drawGuardProp(c, holding, 138, rWy - 6, t);
        drawToiHand(c, 124, rWy, 0.95, 0.12, true);
      } else {
        const rEy = speaking ? 0 + gestR * 0.3 : 16;
        const rWy = speaking ? 24 + gestR : 66 + gestR * 0.4;
        drawArticulatedArm(c, 64, -48, 104, rEy, 84, rWy, '#1d6ff2', 24);
        drawToiHand(c, 84, rWy, 0.94, -0.18, false);
      }

      c.save(); c.translate(0, -162); c.rotate(headBob);
      if (maskOn) drawFreddyMaskIllustration(c);
      else drawGuardHeadFront(c, mood, t, speaking, lookX);
      c.restore();
    }
    c.restore();
  });
}

// ============================================================================
// 2–9. ALL 9 FNAF ANIMATRONICS (Smooth Cel-Shaded Rigs + Articulated Elbows/Knees)
// ============================================================================
function fnafTwitch(t, active) {
  // Smooth eerie mechanical head sway with rare subtle servo tilt (never chaotic spasming!)
  if (!active) return Math.sin(t * 1.8) * 0.04;
  const base = Math.sin(t * 2.4) * 0.07;
  const pulse = Math.pow(Math.max(0, Math.sin(t * 2.1)), 12) * 0.14;
  return base + pulse;
}

export function createWitheredBonnieCard() {
  return createCharacterCard(2.05, 3.10, (c, state, t) => {
    const act = state.action || 'lurk';
    const slumped = act === 'slumped';
    const lunge = act === 'lunge' || act === 'frozen' || !!state.lunging;
    const stalk = act === 'stalk';
    const stride = stalk ? Math.sin(t * 5.2) : 0;
    const stomp = stalk ? Math.abs(Math.cos(t * 5.2)) * 9 : Math.sin(t * 2.0) * 4;
    c.save();
    c.translate(256, (slumped ? 545 : 446) - stomp);
    if (slumped) c.rotate(-0.14);

    // Legs (with smooth alternating stride when stalking!)
    c.save(); c.translate(-44, 86); c.rotate(stride * 0.22);
    c.beginPath(); c.roundRect(-28, 0, 56, slumped ? 76 : 102, 20); sf(c, '#3730a3', 9);
    if (!slumped) {
      c.beginPath(); c.roundRect(-14, 96, 28, 92, 8); sf(c, '#475569', 7);
      c.beginPath(); c.roundRect(-40, 180, 78, 34, 14); sf(c, '#475569', 8);
    }
    c.restore();
    c.save(); c.translate(44, 86); c.rotate(-stride * 0.22);
    c.beginPath(); c.roundRect(-28, 0, 56, slumped ? 76 : 104, 20); sf(c, '#4338ca', 9);
    if (!slumped) {
      c.beginPath(); c.roundRect(-24, 98, 52, 88, 18); sf(c, '#4338ca', 9);
      c.beginPath(); c.roundRect(-32, 178, 82, 36, 16); sf(c, '#4338ca', 8.5);
    }
    c.restore();

    // Cel-shaded Torso
    c.beginPath(); c.roundRect(-84, -92, 168, 192, 48); sf(c, '#4338ca', 10);
    c.save(); c.beginPath(); c.roundRect(-78, -86, 156, 180, 44); c.clip();
    c.fillStyle = 'rgba(22, 16, 68, 0.28)'; c.fillRect(18, -90, 70, 195);
    c.restore();
    c.beginPath(); c.ellipse(0, 14, 54, 68, 0, 0, Math.PI * 2); sf(c, '#6366f1', 7);
    c.beginPath(); c.moveTo(0, -64); c.lineTo(-36, -84); c.lineTo(-36, -44); c.closePath(); sf(c, '#dc2626', 7);
    c.beginPath(); c.moveTo(0, -64); c.lineTo(36, -84); c.lineTo(36, -44); c.closePath(); sf(c, '#dc2626', 7);
    c.beginPath(); c.arc(0, -64, 11, 0, Math.PI * 2); sf(c, '#ef4444', 6);
    // Missing left arm + gentle swaying wires
    c.beginPath(); c.roundRect(-110, -76, 34, 46, 12); sf(c, '#334155', 7);
    c.lineWidth = 7; c.lineCap = 'round';
    c.strokeStyle = '#ef4444'; c.beginPath(); c.moveTo(-102, -32); c.quadraticCurveTo(-132, 22, -118 + Math.sin(t * 3.8) * 5, 68); c.stroke();
    c.strokeStyle = '#38bdf8'; c.beginPath(); c.moveTo(-92, -30); c.quadraticCurveTo(-120, 34, -138 - Math.sin(t * 3.4) * 5, 74); c.stroke();
    // Right articulated reaching arm
    c.save(); c.translate(86, -54); c.rotate((lunge ? -1.15 : -0.22) + Math.sin(t * 2.8) * 0.10);
    c.beginPath(); c.roundRect(-22, 0, 44, 104, 18); sf(c, '#4338ca', 9);
    c.translate(0, 96); c.rotate(-0.48 + Math.sin(t * 3.2) * 0.08);
    c.beginPath(); c.roundRect(-20, 0, 40, 92, 16); sf(c, '#3730a3', 9);
    c.beginPath(); c.arc(0, 98, 24, 0, Math.PI * 2); sf(c, '#4338ca', 8); c.restore();
    // Neck + Faceless Head with smooth creepy tilt & glowing LEDs
    c.beginPath(); c.roundRect(-26, -124, 52, 42, 8); sf(c, '#334155', 7);
    c.save(); c.translate(0, -198); c.rotate(slumped ? 0.28 : fnafTwitch(t, lunge || stalk));
    c.beginPath(); c.roundRect(-62, -184, 36, 118, 18); sf(c, '#4338ca', 9);
    c.save(); c.translate(42, -74); c.rotate(0.45);
    c.beginPath(); c.roundRect(-18, -110, 36, 116, 18); sf(c, '#4338ca', 9); c.restore();
    c.beginPath(); c.roundRect(-80, -78, 160, 148, 38); sf(c, '#4338ca', 10);
    c.beginPath(); c.roundRect(-62, -62, 124, 96, 16); sf(c, '#0a0712', 8);
    c.fillStyle = '#475569'; c.fillRect(-50, -4, 100, 18);
    c.fillStyle = '#f1f5f9'; for (let tx = -38; tx <= 38; tx += 19) c.fillRect(tx - 6, 14, 12, 18);
    const ledPulse = slumped ? 0.35 : (0.88 + 0.12 * Math.sin(t * 7));
    for (const ex of [-28, 28]) {
      const g = c.createRadialGradient(ex, -28, 3, ex, -28, 34 * ledPulse);
      g.addColorStop(0, '#ff3333'); g.addColorStop(0.45, 'rgba(255,30,40,0.58)'); g.addColorStop(1, 'rgba(255,0,0,0)');
      c.fillStyle = g; c.beginPath(); c.arc(ex, -28, 34, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#ffe4e6'; c.beginPath(); c.arc(ex, -28, 7.5, 0, Math.PI * 2); c.fill();
    }
    c.restore(); c.restore();
  });
}

export function createWitheredFoxyCard() {
  return createCharacterCard(2.05, 3.00, (c, state, t) => {
    const act = state.action || 'lurk';
    const lunging = act === 'lunge' || act === 'frozen' || !!state.lunging;
    const stalk = act === 'stalk';
    const strideFreq = lunging ? 9.5 : (stalk ? 6.2 : 2.2);
    const stride = (lunging || stalk) ? Math.sin(t * strideFreq) : 0;
    const bob = (lunging || stalk) ? Math.abs(Math.cos(t * strideFreq)) * (lunging ? 12 : 7) : Math.sin(t * 2.2) * 3.5;

    c.save(); c.translate(256, 452 - bob);
    // Articulated 2-bone knee legs (no stiff planks!)
    for (const side of [-1, 1]) {
      const hipAng = side * stride * (lunging ? 0.42 : 0.24);
      const kneeAng = (lunging || stalk) ? Math.max(0.05, -hipAng * 0.9 + 0.22) : 0.04;
      c.save(); c.translate(side * 34, 78); c.rotate(hipAng);
      c.beginPath(); c.roundRect(-24, 0, 48, 88, 18); sf(c, '#6b3f22', 8.5);
      c.translate(0, 82); c.rotate(kneeAng);
      c.beginPath(); c.roundRect(-14, 0, 28, 102, 8); sf(c, '#475569', 7.5);
      c.beginPath(); c.roundRect(-28, 94, 62, 28, 12); sf(c, '#475569', 8);
      c.restore();
    }

    // Sleek cel-shaded pirate torso leaning cleanly into stalk/lunge
    c.save(); c.rotate(lunging ? -0.07 : (stalk ? -0.03 : 0));
    c.beginPath(); c.roundRect(-78, -92, 156, 182, 52); sf(c, '#dc2626', 10);
    c.save(); c.beginPath(); c.roundRect(-72, -86, 144, 170, 48); c.clip();
    c.fillStyle = 'rgba(110, 14, 18, 0.30)'; c.fillRect(16, -90, 68, 186);
    c.fillStyle = 'rgba(254, 202, 202, 0.16)'; c.beginPath(); c.ellipse(-38, -46, 26, 44, 0.2, 0, Math.PI * 2); c.fill();
    c.restore();
    // Torn chest endo window + belly patch
    c.beginPath(); c.roundRect(-44, -44, 88, 76, 16); sf(c, '#334155', 8);
    c.fillStyle = '#1e293b'; c.fillRect(-30, -28, 60, 12); c.fillRect(-30, -6, 60, 12);

    // Left 2-bone articulated claw arm (elbow bent menacingly, zero T-pose!)
    const lSwing = Math.sin(t * strideFreq) * (lunging ? 18 : 8);
    drawArticulatedArm(c, -74, -50, -118, 6 + lSwing * 0.4, -96, 68 + lSwing, '#b91c1c', 26);
    c.beginPath(); c.arc(-96, 76 + lSwing, 20, 0, Math.PI * 2); sf(c, '#991b1b', 8);

    // Right 2-bone articulated PIRATE HOOK arm (elbow raised & slashing cleanly!)
    const hSlash = Math.sin(t * (lunging ? 6.5 : 3.0)) * (lunging ? 16 : 7);
    const rEx = lunging ? 116 : 114;
    const rEy = lunging ? -4 : 10;
    const rWx = lunging ? 138 : 132;
    const rWy = lunging ? -68 + hSlash : -34 + hSlash;
    drawArticulatedArm(c, 74, -50, rEx, rEy, rWx, rWy, '#b91c1c', 26);
    // Steel wrist cuff + gleaming curved pirate hook!
    c.save(); c.translate(rWx, rWy); c.rotate(lunging ? 0.25 : 0.45);
    c.beginPath(); c.roundRect(-18, -14, 36, 22, 7); sf(c, '#475569', 7);
    c.beginPath(); c.arc(4, -38, 28, -Math.PI * 0.90, Math.PI * 0.48);
    c.strokeStyle = INK; c.lineWidth = 22; c.lineCap = 'round'; c.stroke();
    c.strokeStyle = '#f1f5f9'; c.lineWidth = 11; c.stroke();
    c.restore();

    // Expressive cel-shaded Foxy head + hinged snapping jaw!
    c.save(); c.translate(0, -172); c.rotate(fnafTwitch(t, lunging || stalk));
    for (const s of [-1, 1]) {
      c.beginPath(); c.moveTo(s * 30, -56); c.lineTo(s * 78, -142); c.lineTo(s * 68, -40); c.closePath(); sf(c, '#dc2626', 9.5);
      c.beginPath(); c.moveTo(s * 42, -62); c.lineTo(s * 68, -112); c.lineTo(s * 60, -52); c.closePath(); c.fillStyle = '#7f1d1d'; c.fill();
    }
    c.beginPath(); c.ellipse(0, 0, 84, 70, 0, 0, Math.PI * 2); sf(c, '#dc2626', 10);
    // Snapping lower jaw + razor white fangs
    const jaw = lunging ? (24 + Math.sin(t * 9.0) * 7) : (10 + Math.sin(t * 2.8) * 3);
    c.beginPath(); c.roundRect(-50, 22 + jaw, 100, 38, 15); sf(c, '#7f1d1d', 8.5);
    c.fillStyle = '#ffffff';
    for (let tx = -34; tx <= 34; tx += 17) {
      c.beginPath(); c.moveTo(tx - 6, 22); c.lineTo(tx, 38); c.lineTo(tx + 6, 22); c.fill();
      c.beginPath(); c.moveTo(tx - 6, 24 + jaw); c.lineTo(tx, 8 + jaw); c.lineTo(tx + 6, 24 + jaw); c.fill();
    }
    c.beginPath(); c.ellipse(0, 10, 52, 27, 0, 0, Math.PI * 2); sf(c, '#ef4444', 8);
    c.beginPath(); c.ellipse(0, -2, 16, 10, 0, 0, Math.PI * 2); sf(c, '#111', 6);
    c.beginPath(); c.arc(-28, -24, 19, 0, Math.PI * 2); sf(c, '#0a0712', 6.5);
    c.fillStyle = '#fde047'; c.beginPath(); c.arc(-28, -24, 8.5, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.ellipse(28, lunging ? -46 : -24, 22, 18, lunging ? -0.3 : 0, 0, Math.PI * 2); sf(c, '#141020', 7);
    if (lunging) {
      c.beginPath(); c.arc(28, -24, 19, 0, Math.PI * 2); sf(c, '#0a0712', 6.5);
      c.fillStyle = '#fde047'; c.beginPath(); c.arc(28, -24, 8.5, 0, Math.PI * 2); c.fill();
    }
    c.restore();
    c.restore();
    c.restore();
  });
}

export function createToyBonnieCard() {
  return createCharacterCard(1.85, 2.85, (c, state, t) => {
    const lunge = state.action === 'lunge' || state.action === 'frozen';
    const sway = Math.sin(t * 3.8) * 6;
    c.save(); c.translate(256, 452 + sway);
    for (const s of [-1, 1]) {
      c.beginPath(); c.roundRect(s * 34 - 24, 72, 48, 198, 20); sf(c, '#38bdf8', 9);
      c.beginPath(); c.roundRect(s * 34 - 30, 252, 64, 32, 14); sf(c, '#38bdf8', 8);
    }
    c.beginPath(); c.roundRect(-68, -86, 136, 174, 46); sf(c, '#38bdf8', 10);
    c.save(); c.beginPath(); c.roundRect(-62, -80, 124, 162, 42); c.clip();
    c.fillStyle = 'rgba(12, 74, 110, 0.24)'; c.fillRect(14, -84, 58, 174);
    c.restore();
    c.beginPath(); c.ellipse(0, 12, 44, 58, 0, 0, Math.PI * 2); c.fillStyle = '#bae6fd'; c.fill();
    c.beginPath(); c.moveTo(0, -58); c.lineTo(-34, -76); c.lineTo(-34, -40); c.closePath(); sf(c, '#ef4444', 7);
    c.beginPath(); c.moveTo(0, -58); c.lineTo(34, -76); c.lineTo(34, -40); c.closePath(); sf(c, '#ef4444', 7);
    for (const s of [-1, 1]) {
      const aSw = Math.sin(t * 3.0 + s) * 10;
      drawArticulatedArm(c, s * 66, -48, s * 106, lunge ? -12 : 12, s * (lunge ? 124 : 88), (lunge ? -62 : 56) + aSw, '#38bdf8', 24);
      c.beginPath(); c.arc(s * (lunge ? 124 : 88), (lunge ? -68 : 62) + aSw, 18, 0, Math.PI * 2); sf(c, '#38bdf8', 8);
    }
    c.save(); c.translate(0, -162); c.rotate(fnafTwitch(t, lunge));
    for (const s of [-1, 1]) {
      c.save(); c.translate(s * 30, -64); c.rotate(s * 0.14 + Math.sin(t * 3 + s) * 0.05);
      c.beginPath(); c.roundRect(-18, -112, 36, 118, 18); sf(c, '#38bdf8', 9);
      c.fillStyle = '#bae6fd'; c.beginPath(); c.roundRect(-9, -92, 18, 82, 9); c.fill(); c.restore();
    }
    c.beginPath(); c.ellipse(0, 0, 74, 66, 0, 0, Math.PI * 2); sf(c, '#38bdf8', 10);
    c.beginPath(); c.ellipse(0, 26, 52, 30, 0, 0, Math.PI * 2); sf(c, '#e0f2fe', 7.5);
    c.fillStyle = '#ef4444'; c.beginPath(); c.arc(-48, 18, 15, 0, Math.PI * 2); c.fill(); c.beginPath(); c.arc(48, 18, 15, 0, Math.PI * 2); c.fill();
    for (const ex of [-26, 26]) {
      c.beginPath(); c.arc(ex, -14, 18, 0, Math.PI * 2); sf(c, '#ffffff', 6.5);
      c.fillStyle = '#22c55e'; c.beginPath(); c.arc(ex, -14, lunge ? 6 : 10, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#111'; c.beginPath(); c.arc(ex, -14, lunge ? 3 : 5, 0, Math.PI * 2); c.fill();
    }
    c.restore(); c.restore();
  });
}

export function createBalloonBoyCard() {
  return createCharacterCard(1.55, 2.25, (c, state, t) => {
    const bounce = Math.abs(Math.sin(t * 5.2)) * 10;
    c.save(); c.translate(256, 488 - bounce);
    for (const s of [-1, 1]) {
      c.beginPath(); c.roundRect(s * 30 - 22, 68, 44, 146, 16); sf(c, '#1d4ed8', 9);
      c.beginPath(); c.roundRect(s * 30 - 28, 200, 62, 32, 12); sf(c, '#78350f', 8);
    }
    c.beginPath(); c.roundRect(-64, -68, 128, 152, 42); sf(c, '#2563eb', 10);
    c.fillStyle = '#dc2626'; c.fillRect(-58, -32, 116, 28); c.fillRect(-58, 22, 116, 28);
    c.beginPath(); c.roundRect(-64, -68, 128, 152, 42); sf(c, null, 10);
    for (const s of [-1, 1]) {
      c.save(); c.translate(s * 66, -34); c.rotate(s * 0.45 + Math.sin(t * 6 + s) * 0.14);
      c.beginPath(); c.roundRect(-16, 0, 32, 92, 14); sf(c, '#dc2626', 8); c.restore();
    }
    c.save(); c.translate(92, 6 + Math.sin(t * 6) * 8);
    c.beginPath(); c.roundRect(-22, -34, 44, 68, 8); sf(c, '#facc15', 7);
    c.fillStyle = '#141224'; c.fillRect(-18, 0, 36, 30); c.restore();

    c.save(); c.translate(0, -142); c.rotate(Math.sin(t * 4) * 0.08);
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
    const lunge = state.action === 'lunge' || state.action === 'frozen';
    const stalk = state.action === 'stalk' || lunge;
    const stride = stalk ? Math.sin(t * 11) : Math.sin(t * 2.8) * 0.18;
    c.save(); c.translate(256, 455 - Math.abs(Math.cos(t * (stalk ? 11 : 2.8))) * (stalk ? 14 : 4));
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
      c.save(); c.translate(side * 60, -48); c.rotate(side * (lunge ? -1.25 : 0.45) + Math.sin(t * 10 + side) * 0.22);
      c.beginPath(); c.roundRect(-18, 0, 36, 118, 16); sf(c, '#facc15', 8.5);
      c.beginPath(); c.arc(0, 124, 18, 0, Math.PI * 2); sf(c, '#facc15', 7.5); c.restore();
    }
    c.save(); c.translate(0, -152); c.rotate(fnafTwitch(t, lunge));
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
    c.beginPath(); c.ellipse(0, 26, 24, lunge ? 26 : 18, 0, 0, Math.PI * 2); sf(c, '#0c0812', 7);
    c.restore(); c.restore();
  });
}

export function createPuppetCard() {
  return createCharacterCard(1.75, 2.75, (c, state, t) => {
    const act = state.action || 'lurk';
    const angry = !!state.angry || act === 'lunge';
    const friendly = act === 'friendly';
    c.save(); c.translate(256, 390 + Math.sin(t * 2.8) * 16);
    for (const side of [-1, 1]) {
      c.save(); c.translate(side * 24, 132); c.rotate(side * 0.08 + Math.sin(t * 2.5 + side) * 0.07);
      c.beginPath(); c.roundRect(-14, 0, 28, 195, 14); sf(c, '#120e1c', 8);
      c.fillStyle = '#f8fafc'; for (let y = 26; y < 175; y += 34) c.fillRect(-10, y, 20, 14); c.restore();
    }
    c.beginPath(); c.moveTo(-42, -52); c.quadraticCurveTo(-56, 56, -26, 142); c.lineTo(26, 142); c.quadraticCurveTo(56, 56, 42, -52); c.closePath();
    sf(c, '#120e1c', 9.5);
    for (const by of [-8, 36, 80]) { c.beginPath(); c.arc(0, by, 11, 0, Math.PI * 2); sf(c, '#f8fafc', 5); }
    for (const side of [-1, 1]) {
      const armAng = angry ? -1.10 : (friendly ? 0.25 : -0.45);
      c.save(); c.translate(side * 38, -28); c.rotate(side * armAng + Math.sin(t * 3.0 + side) * 0.14);
      c.beginPath(); c.roundRect(0, -13, side * 145, 26, 13); sf(c, '#120e1c', 8);
      c.fillStyle = '#f8fafc'; for (let s = 1; s <= 4; s++) c.fillRect(side * (s * 28) - 6, -9, 12, 18);
      for (let f = -1; f <= 1; f++) { c.beginPath(); c.moveTo(side * 142, 0); c.lineTo(side * 176, f * 18); c.strokeStyle = INK; c.lineWidth = 8; c.lineCap = 'round'; c.stroke(); }
      c.restore();
    }
    c.save(); c.translate(0, -136); c.rotate(friendly ? (0.16 + Math.sin(t * 2) * 0.04) : Math.sin(t * 2.2) * 0.08);
    c.beginPath(); c.ellipse(0, 0, 68, 84, 0, 0, Math.PI * 2); sf(c, '#ffffff', 10);
    c.fillStyle = '#7e22ce';
    for (const sx of [-28, 28]) {
      c.beginPath(); c.moveTo(sx - 8, 6); c.quadraticCurveTo(sx - 14, 38, sx - 3, 60); c.lineTo(sx + 9, 58); c.quadraticCurveTo(sx + 3, 34, sx + 8, 6); c.closePath(); c.fill();
    }
    for (const sx of [-28, 28]) {
      c.beginPath(); c.ellipse(sx, -14, 16, 20, 0, 0, Math.PI * 2); c.fillStyle = '#09060e'; c.fill();
      if (angry || friendly) { c.fillStyle = friendly ? '#fde047' : '#ffffff'; c.beginPath(); c.arc(sx, -14, 5.5, 0, Math.PI * 2); c.fill(); }
    }
    c.fillStyle = '#ef4444'; c.beginPath(); c.arc(-46, 16, 14, 0, Math.PI * 2); c.fill(); c.beginPath(); c.arc(46, 16, 14, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#dc2626'; c.lineWidth = 8.5; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-32, 34); c.quadraticCurveTo(0, friendly ? 62 : 54, 32, 34); c.stroke();
    c.restore(); c.restore();
  });
}

export function createMangleCard() {
  return createCharacterCard(2.1, 2.1, (c, state, t) => {
    const lunge = state.action === 'lunge';
    c.save(); c.translate(256, 256);
    for (const [jx, jy] of [[-165, -240], [-75, -245], [85, -245], [170, -238]]) {
      c.beginPath(); c.moveTo(0, 10); c.quadraticCurveTo(jx * 0.5, jy * 0.5 + Math.sin(t * 4.5) * 20, jx, jy);
      c.strokeStyle = INK; c.lineWidth = 26; c.lineCap = 'round'; c.stroke();
      c.strokeStyle = '#64748b'; c.lineWidth = 14; c.stroke();
    }
    c.save(); c.translate(0, lunge ? 86 : 58); c.rotate(Math.PI + Math.sin(t * 2.8) * 0.16);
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
    const act = state.action || 'lurk';
    const slumped = act === 'slumped' || (isGolden && act === 'lurk');
    const lunge = act === 'lunge';
    c.save(); c.translate(256, (slumped ? 545 : 444) + Math.sin(t * 2.2) * 5);
    if (slumped) {
      // Slumped forward seated legs!
      for (const s of [-1, 1]) {
        c.save(); c.translate(s * 54, 78); c.rotate(s * 0.42);
        c.beginPath(); c.roundRect(-28, 0, 56, 135, 22); sf(c, main, 9);
        c.beginPath(); c.roundRect(-34, 118, 72, 34, 14); sf(c, main, 8.5); c.restore();
      }
    } else {
      for (const s of [-1, 1]) {
        c.beginPath(); c.roundRect(s * 46 - 30, 84, 60, 188, 24); sf(c, main, 9.5);
        c.beginPath(); c.roundRect(s * 46 - 38, 260, 82, 38, 16); sf(c, main, 9);
      }
    }
    c.beginPath(); c.roundRect(-88, -94, 176, 198, 52); sf(c, main, 10);
    c.save(); c.beginPath(); c.roundRect(-82, -88, 164, 186, 48); c.clip();
    c.fillStyle = isGolden ? 'rgba(133, 77, 14, 0.25)' : 'rgba(56, 26, 10, 0.28)';
    c.fillRect(22, -92, 72, 196);
    c.restore();
    c.beginPath(); c.ellipse(0, 16, 58, 72, 0, 0, Math.PI * 2); sf(c, muz, 7);
    c.beginPath(); c.moveTo(0, -64); c.lineTo(-36, -84); c.lineTo(-36, -44); c.closePath(); sf(c, '#141122', 7);
    c.beginPath(); c.moveTo(0, -64); c.lineTo(36, -84); c.lineTo(36, -44); c.closePath(); sf(c, '#141122', 7);
    for (const s of [-1, 1]) {
      const bSw = Math.sin(t * 2.5 + s) * 8;
      drawArticulatedArm(c, s * 86, -54, s * 124, lunge ? -10 : 20, s * (lunge ? 140 : 104), (lunge ? -66 : 74) + bSw, main, 30);
      c.beginPath(); c.arc(s * (lunge ? 140 : 104), (lunge ? -72 : 80) + bSw, 22, 0, Math.PI * 2); sf(c, main, 8.5);
    }
    c.save(); c.translate(0, -184); c.rotate(slumped ? 0.22 : fnafTwitch(t, lunge || isGolden));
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
      if (!isGolden || Math.sin(t * 9) > 0.05 || lunge) {
        c.fillStyle = isGolden ? '#fef08a' : '#ffffff'; c.beginPath(); c.arc(sx, -22, 6, 0, Math.PI * 2); c.fill();
      }
    }
    c.restore(); c.restore();
  });
}

// ============================================================================
// FLOATING 3D STORY COUNTER BADGE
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
    } else if (icon === 'calendar') {
      ctx.beginPath(); ctx.roundRect(-20, -18, 40, 38, 6); ctx.fillStyle = '#f8fafc'; ctx.fill(); ctx.strokeStyle = '#18122b'; ctx.lineWidth = 4; ctx.stroke();
      ctx.fillStyle = '#ef4444'; ctx.fillRect(-18, -16, 36, 12);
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
