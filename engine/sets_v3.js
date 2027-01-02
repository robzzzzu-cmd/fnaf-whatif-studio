/**
 * FNAF What If Studio — 8 Densely Dressed, Zero-Z-Fighting V4 3D Environments
 * Sets: office, hallway_corridor, dining, parts_service, prize_corner, vent_shaft, sunrise_exit, bus_stop
 *
 * Strict Geometry Rules (eliminates all z-fighting & prop clipping):
 *   - Every adjacent wall/pillar/lintel/frame uses strictly non-overlapping bounds.
 *   - All posters, sticky notes, CRT screens, and wall decals sit >= 0.03m proud of wall faces with polygonOffset.
 *   - Office chair is exposed via userData.chair so the director moves it aside whenever the guard stands.
 *   - Office desk lamp has a complete grounded base + articulated neck + shade (zero floating parts).
 *   - Desk sits at z = -1.45 (depth 1.10 -> -2.00..-0.90) with fan tucked at right corner so center sightlines stay clear.
 */

import * as THREE from '/three/three.module.js';

function mat(color, opts = {}) {
  const m = new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.62,
    metalness: opts.metalness ?? 0.08,
    map: opts.map || null,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 1.0,
    transparent: opts.transparent || false,
    opacity: opts.opacity ?? 1.0,
    side: opts.side ?? THREE.FrontSide,
    polygonOffset: opts.polygonOffset || false,
    polygonOffsetFactor: opts.polygonOffsetFactor ?? 0,
    polygonOffsetUnits: opts.polygonOffsetUnits ?? 0,
  });
  return m;
}

function addBox(parent, w, h, d, m, x, y, z, rx = 0, ry = 0, rz = 0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  mesh.position.set(x, y, z);
  mesh.rotation.set(rx, ry, rz);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

const _glowCache = {};
function addFloorGlow(parent, x, z, radius, innerRgba, y = 0.014) {
  let tex = _glowCache[innerRgba];
  if (!tex) {
    const cv = document.createElement('canvas'); cv.width = 128; cv.height = 128;
    const c = cv.getContext('2d');
    const rg = c.createRadialGradient(64, 64, 4, 64, 64, 62);
    rg.addColorStop(0, innerRgba);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = rg; c.fillRect(0, 0, 128, 128);
    tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    _glowCache[innerRgba] = tex;
  }
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 2, radius * 2),
    new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}

function makeCheckeredTileTex(c1, c2, rx = 8, ry = 8) {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 512;
  const c = cv.getContext('2d');
  c.fillStyle = c1; c.fillRect(0, 0, 512, 512);
  c.fillStyle = c2; c.fillRect(0, 0, 256, 256); c.fillRect(256, 256, 256, 256);
  c.strokeStyle = 'rgba(0,0,0,0.42)'; c.lineWidth = 8;
  for (const [x, y] of [[0, 0], [256, 0], [0, 256], [256, 256]]) {
    c.strokeRect(x + 2, y + 2, 252, 252);
    const gr = c.createLinearGradient(x, y, x + 256, y + 256);
    gr.addColorStop(0, 'rgba(255,255,255,0.10)'); gr.addColorStop(1, 'rgba(0,0,0,0.10)');
    c.fillStyle = gr; c.fillRect(x + 6, y + 6, 244, 244);
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  return tex;
}

function makeFnafWallTex(rx = 5, upper = '#332b50', lower = '#262040') {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 512;
  const c = cv.getContext('2d');
  c.fillStyle = upper; c.fillRect(0, 0, 512, 306);
  c.fillStyle = lower; c.fillRect(0, 306, 512, 206);
  c.strokeStyle = 'rgba(10, 8, 22, 0.34)'; c.lineWidth = 4;
  for (let x = 0; x < 512; x += 32) { c.beginPath(); c.moveTo(x, 316); c.lineTo(x, 490); c.stroke(); }
  c.fillStyle = '#dc2626'; c.fillRect(0, 282, 512, 12);
  for (let x = 0; x < 512; x += 32) { c.fillStyle = (x / 32) % 2 === 0 ? '#f1f5f9' : '#0f172a'; c.fillRect(x, 294, 32, 28); }
  c.fillStyle = '#dc2626'; c.fillRect(0, 322, 512, 12);
  c.fillStyle = '#141122'; c.fillRect(0, 486, 512, 26);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.set(rx, 1);
  return tex;
}

function makeBrickTex(base = '#9c4f3b', mortar = '#6e3b2e', rx = 4, ry = 3) {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256;
  const c = cv.getContext('2d');
  c.fillStyle = mortar; c.fillRect(0, 0, 256, 256);
  const shades = [base, '#a85a43', '#8c4432', '#b2624a'];
  for (let row = 0; row < 8; row++) {
    const off = (row % 2) * 32;
    for (let col = -1; col < 5; col++) {
      c.fillStyle = shades[(row * 3 + col + 8) % shades.length];
      c.fillRect(col * 64 + off + 3, row * 32 + 3, 58, 26);
    }
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  return tex;
}

function makeMetalVentTex(rx = 6, ry = 2) {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256;
  const c = cv.getContext('2d');
  c.fillStyle = '#334155'; c.fillRect(0, 0, 256, 256);
  c.strokeStyle = '#1e293b'; c.lineWidth = 8;
  c.strokeRect(4, 4, 248, 248);
  c.fillStyle = '#475569';
  for (let y = 24; y < 240; y += 32) c.fillRect(16, y, 224, 6);
  for (const [rxp, ryp] of [[18, 18], [238, 18], [18, 238], [238, 238]]) {
    c.fillStyle = '#94a3b8'; c.beginPath(); c.arc(rxp, ryp, 6, 0, Math.PI * 2); c.fill();
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  return tex;
}

function makeCrtCamTex(camTitle, accent = '#38bdf8') {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 192;
  const c = cv.getContext('2d');
  c.fillStyle = '#09131c'; c.fillRect(0, 0, 256, 192);
  c.strokeStyle = 'rgba(56,189,248,0.28)'; c.lineWidth = 2;
  c.strokeRect(40, 38, 176, 108);
  c.beginPath(); c.moveTo(0, 0); c.lineTo(40, 38); c.moveTo(256, 0); c.lineTo(216, 38);
  c.moveTo(0, 192); c.lineTo(40, 146); c.moveTo(256, 192); c.lineTo(216, 146); c.stroke();
  c.fillStyle = 'rgba(255,255,255,0.06)';
  for (let y = 0; y < 192; y += 6) c.fillRect(0, y, 256, 2);
  c.fillStyle = '#ef4444'; c.beginPath(); c.arc(24, 24, 7, 0, Math.PI * 2); c.fill();
  c.fillStyle = accent; c.font = '900 20px monospace'; c.fillText(camTitle, 40, 31);
  c.fillStyle = '#94a3b8'; c.font = 'bold 14px monospace'; c.fillText('LIVE FEED', 18, 176);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; return tex;
}

function makeArcadeScreenTex(title, bg, fg) {
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 128;
  const c = cv.getContext('2d');
  c.fillStyle = bg; c.fillRect(0, 0, 128, 128);
  c.fillStyle = fg; c.font = '900 20px monospace'; c.textAlign = 'center'; c.fillText(title, 64, 46);
  c.fillStyle = '#fde047'; c.fillRect(28, 72, 20, 20); c.fillRect(80, 72, 20, 20);
  c.fillStyle = '#ffffff'; c.fillRect(46, 98, 36, 10);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; return tex;
}

function makeStickyTex(txt) {
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 128;
  const c = cv.getContext('2d');
  c.fillStyle = '#fef08a'; c.fillRect(0, 0, 128, 128);
  c.fillStyle = '#facc15'; c.fillRect(0, 0, 128, 22);
  c.fillStyle = '#1e1b4b'; c.font = '900 22px monospace'; c.textAlign = 'center';
  txt.split('\n').forEach((ln, i) => c.fillText(ln, 64, 60 + i * 28));
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; return tex;
}

function makePosterTex(title, sub, bg, fg, bearCol) {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 340;
  const c = cv.getContext('2d');
  c.fillStyle = bg; c.fillRect(0, 0, 256, 340);
  c.strokeStyle = '#facc15'; c.lineWidth = 8; c.strokeRect(8, 8, 240, 324);
  c.fillStyle = fg; c.font = '900 32px "Liberation Sans", sans-serif'; c.textAlign = 'center'; c.fillText(title, 128, 56);
  c.fillStyle = bearCol; c.beginPath(); c.arc(128, 178, 60, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.arc(82, 124, 22, 0, Math.PI * 2); c.fill(); c.beginPath(); c.arc(174, 124, 22, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#f8fafc'; c.font = 'bold 20px sans-serif'; c.fillText(sub, 128, 300);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; return tex;
}

function makeFazbearsFrightTex() {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 640;
  const c = cv.getContext('2d');
  c.fillStyle = '#12180e'; c.fillRect(0, 0, 512, 640);
  const g = c.createRadialGradient(256, 330, 18, 256, 330, 240);
  g.addColorStop(0, 'rgba(132, 204, 22, 0.72)'); g.addColorStop(1, 'rgba(18, 24, 14, 0)');
  c.fillStyle = g; c.fillRect(0, 0, 512, 640);
  c.fillStyle = '#3f6212';
  c.beginPath(); c.roundRect(184, 170, 42, 120, 18); c.fill();
  c.beginPath(); c.roundRect(284, 205, 42, 85, 18); c.fill();
  c.beginPath(); c.arc(256, 340, 92, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#ecfccb'; c.beginPath(); c.arc(224, 326, 13, 0, Math.PI * 2); c.fill(); c.beginPath(); c.arc(288, 326, 13, 0, Math.PI * 2); c.fill();
  c.textAlign = 'center';
  c.fillStyle = '#a3e635'; c.font = '900 48px "Liberation Sans", sans-serif'; c.fillText("FAZBEAR'S FRIGHT", 256, 76);
  c.fillStyle = '#f8fafc'; c.font = '900 26px "Liberation Sans", sans-serif'; c.fillText('THE HORROR ATTRACTION', 256, 118);
  c.fillStyle = '#ef4444'; c.font = '900 42px "Liberation Sans", sans-serif'; c.fillText('NIGHT GUARD WANTED', 256, 520);
  c.fillStyle = '#fde047'; c.font = '900 26px monospace'; c.fillText('APPLY TONIGHT - $120/WK', 256, 574);
  c.strokeStyle = '#65a30d'; c.lineWidth = 14; c.strokeRect(7, 7, 498, 626);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; return tex;
}

// ============================================================================
// 1. FNAF 2 SECURITY OFFICE (ZERO WALL OVERLAP, GROUNDED LAMP, MOVABLE CHAIR)
// ============================================================================
export function createOfficeSetV3() {
  const grp = new THREE.Group();
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 24),
    mat(0xffffff, { map: makeCheckeredTileTex('#4e466d', '#1f1a33', 10, 16), roughness: 0.34, metalness: 0.14 })
  );
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, -5.0); floor.receiveShadow = true; grp.add(floor);

  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 24),
    mat(0x161229, { roughness: 0.92 })
  );
  ceiling.rotation.x = Math.PI / 2; ceiling.position.set(0, 4.62, -5.0); grp.add(ceiling);

  const wallMat = mat(0xffffff, { map: makeFnafWallTex(4), roughness: 0.78 });
  const hallWallMat = mat(0xffffff, { map: makeFnafWallTex(6, '#261f3f', '#1c1730'), roughness: 0.82 });
  const trimMat = mat(0x1b162e, { roughness: 0.58 });
  const metalMat = mat(0x64748b, { metalness: 0.72, roughness: 0.34 });

  // Strictly non-overlapping office & hallway shell!
  // Side walls: x = -4.60 (-4.80..-4.40) and +4.60 (+4.40..+4.80), z = -3.60..+5.40 (d=9.0, center +0.90)
  addBox(grp, 0.40, 4.60, 9.0, wallMat, -4.60, 2.30, 0.90);
  addBox(grp, 0.40, 4.60, 9.0, wallMat,  4.60, 2.30, 0.90);

  // Back walls: z = -4.00..-3.60 (d=0.40, center -3.80)
  // Left back wall: x = -4.40..-1.80 (w=2.60, center -3.10)
  addBox(grp, 2.60, 4.60, 0.40, wallMat, -3.10, 2.30, -3.80);
  // Right back wall: x = +1.80..+4.40 (w=2.60, center +3.10)
  addBox(grp, 2.60, 4.60, 0.40, wallMat,  3.10, 2.30, -3.80);
  // Center doorway lintel: x = -1.80..+1.80 (w=3.60), y = 3.45..4.60 (h=1.15, center 4.025)
  addBox(grp, 3.60, 1.15, 0.40, wallMat,  0.00, 4.025, -3.80);
  // Clean dark doorway trim beam right beneath lintel
  addBox(grp, 3.60, 0.14, 0.46, trimMat, 0.00, 3.38, -3.80);

  // Hallway walls: start strictly behind back wall at z = -4.00..-16.00 (d=12.0, center -10.0)
  // Left hall wall x = -2.20..-1.80 (center -2.00), right hall wall x = +1.80..+2.20 (center +2.00)
  addBox(grp, 0.40, 4.60, 12.0, hallWallMat, -2.00, 2.30, -10.0);
  addBox(grp, 0.40, 4.60, 12.0, hallWallMat,  2.00, 2.30, -10.0);
  // Far hallway back wall at z = -16.20
  addBox(grp, 4.40, 4.60, 0.40, mat(0x141024), 0, 2.30, -16.20);

  // Hallway overhead fluorescent fixture
  const hallLamp = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 0.34), new THREE.MeshBasicMaterial({ color: 0xe0e7ff }));
  hallLamp.position.set(0, 4.52, -7.2); grp.add(hallLamp);

  // Non-overlapping metallic air vents proud of z = -3.60
  for (const sx of [-1, 1]) {
    const vx = sx * 3.12;
    // Recessed dark void cleanly at z = -3.57 (proud of -3.60 wall!)
    const hole = new THREE.Mesh(
      new THREE.PlaneGeometry(1.36, 1.24),
      mat(0x07050d, { roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -1 })
    );
    hole.position.set(vx, 0.78, -3.57); grp.add(hole);
    // Top & bottom bars: w = 1.66, y = 1.48 & 0.08, z = -3.45 (spans -3.56..-3.34)
    addBox(grp, 1.66, 0.16, 0.22, metalMat, vx, 1.48, -3.45);
    addBox(grp, 1.66, 0.16, 0.22, metalMat, vx, 0.08, -3.45);
    // Left & right pillars: fit strictly between y = 0.16..1.40 (h = 1.24)
    addBox(grp, 0.16, 1.24, 0.22, metalMat, vx - 0.75, 0.78, -3.45);
    addBox(grp, 0.16, 1.24, 0.22, metalMat, vx + 0.75, 0.78, -3.45);
  }

  // Festive bunting flags hung cleanly in front of back wall (z = -3.32)
  const bCols = [0xef4444, 0xfacc15, 0x38bdf8, 0xa855f7, 0x22c55e];
  for (let i = 0; i < 12; i++) {
    const fl = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.42, 3), mat(bCols[i % bCols.length]));
    fl.rotation.x = Math.PI; fl.position.set(-4.0 + i * 0.73, 3.92, -3.32); grp.add(fl);
  }

  // Celebrate poster cleanly proud of back wall at z = -3.55
  const cel = new THREE.Mesh(
    new THREE.PlaneGeometry(1.16, 1.54),
    mat(0xffffff, { map: makePosterTex('CELEBRATE!', 'FREDDY FAZBEAR', '#231d3d', '#fde047', '#a86b3c'), polygonOffset: true, polygonOffsetFactor: -1 })
  );
  cel.position.set(-3.45, 2.70, -3.55); grp.add(cel);

  // Sticky notes cleanly spaced at z = -3.52 (never overlapping poster or clock!)
  const stickyGrp = new THREE.Group();
  const stickyMatOpts = { polygonOffset: true, polygonOffsetFactor: -2 };
  for (const [nx, ny, lbl, rz] of [
    [-2.42, 2.95, 'FOXY\n8 SEC', 0.06],
    [-2.20, 2.32, 'WIND\nCAM 11', -0.08],
    [-2.46, 1.82, 'MASK\n0.4s', 0.05],
    [ 2.25, 2.68, 'BB\nLEFT', -0.06],
    [ 2.86, 2.18, 'TOY\nBON', 0.07],
    [ 2.25, 1.84, 'NO\nDOORS', -0.04],
    [ 3.55, 2.28, '6:00\nAM', 0.06],
  ]) {
    const s = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.42), mat(0xffffff, { map: makeStickyTex(lbl), ...stickyMatOpts }));
    s.position.set(nx, ny, -3.52); s.rotation.z = rz; stickyGrp.add(s);
  }
  grp.add(stickyGrp);

  // Dynamic Diegetic LED Wall Clock (frame at -3.50, display plane at -3.41)
  const clkCv = document.createElement('canvas'); clkCv.width = 256; clkCv.height = 128;
  const clkCtx = clkCv.getContext('2d');
  const clkTex = new THREE.CanvasTexture(clkCv); clkTex.colorSpace = THREE.SRGBColorSpace;
  addBox(grp, 1.56, 0.76, 0.16, trimMat, 3.15, 3.25, -3.50);
  const clk = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 0.62), new THREE.MeshBasicMaterial({ map: clkTex }));
  clk.position.set(3.15, 3.25, -3.41); grp.add(clk);
  let lastClk = '';
  function updateClock(night, clock) {
    const k = `${night}_${clock}`;
    if (k === lastClk) return; lastClk = k;
    clkCtx.fillStyle = '#110d24'; clkCtx.fillRect(0, 0, 256, 128);
    clkCtx.strokeStyle = '#38bdf8'; clkCtx.lineWidth = 6; clkCtx.strokeRect(6, 6, 244, 116);
    clkCtx.textAlign = 'center';
    clkCtx.fillStyle = '#94a3b8'; clkCtx.font = '900 22px monospace'; clkCtx.fillText(night || 'NIGHT 1', 128, 40);
    clkCtx.fillStyle = clock === '6:00 AM' ? '#fde047' : '#38bdf8'; clkCtx.font = '900 44px monospace'; clkCtx.fillText(clock || '12:00 AM', 128, 96);
    clkTex.needsUpdate = true;
  }
  updateClock('NIGHT 1', '12:00 AM');

  // Security Desk positioned cleanly at z = -1.45 (depth 1.10 -> spans z = -2.00..-0.90)
  const desk = new THREE.Group(); desk.position.set(0, 0, -1.45);
  // Tabletop y = 0.89..1.03 (center 0.96, h=0.14)
  addBox(desk, 3.60, 0.14, 1.10, mat(0x475569, { roughness: 0.44, metalness: 0.35 }), 0, 0.96, 0);
  // Pedestal & leg strictly BELOW tabletop (y = 0..0.89 -> h=0.89, center 0.445)
  addBox(desk, 0.72, 0.89, 0.96, mat(0x334155, { metalness: 0.40 }), -1.36, 0.445, 0);
  addBox(desk, 0.14, 0.89, 0.96, metalMat, 1.64, 0.445, 0);
  // Stacked CRT security monitors cleanly seated on desktop (y = 1.03..1.51 & 1.52..2.00)
  for (const [label, col, mx, my, rot] of [['CAM 11', '#38bdf8', -1.24, 1.27, 0.26], ['CAM 01', '#4ade80', -1.16, 1.76, 0.18]]) {
    const m = addBox(desk, 0.68, 0.48, 0.46, mat(0x283347), mx, my, -0.04, 0, rot, 0);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.36), new THREE.MeshBasicMaterial({ map: makeCrtCamTex(label, col) }));
    scr.position.z = 0.24; m.add(scr);
  }
  // GROUNDED Desk Lamp (base + angled neck + shade + warm bulb — zero floating parts!)
  const lampGrp = new THREE.Group(); lampGrp.position.set(-0.56, 1.03, -0.22);
  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.05, 14), mat(0x1e293b, { metalness: 0.6 }));
  lampBase.position.y = 0.025; lampGrp.add(lampBase);
  const lampStem = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.46, 8), metalMat);
  lampStem.position.set(0.05, 0.24, 0); lampStem.rotation.z = -0.22; lampGrp.add(lampStem);
  const lampShade = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.18, 14), mat(0xf59e0b, { emissive: 0xd97706, emissiveIntensity: 0.7 }));
  lampShade.position.set(0.14, 0.46, 0.04); lampShade.rotation.z = -0.45; lampGrp.add(lampShade);
  desk.add(lampGrp);

  // Soda cup cleanly resting on desktop (y = 1.03 + 0.12 = 1.15)
  const soda = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.055, 0.24, 12), mat(0xef4444));
  soda.position.set(0.32, 1.15, 0.18); desk.add(soda);

  // Spinning Fan tucked cleanly at far right corner of desk (x = 1.44, never blocking center characters!)
  const fanGrp = new THREE.Group(); fanGrp.position.set(1.44, 1.03, 0.08); fanGrp.rotation.y = -0.42;
  const fanBase = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 0.06, 12), mat(0x1e293b));
  fanBase.position.y = 0.03; fanGrp.add(fanBase);
  const fanNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.20, 8), mat(0x334155));
  fanNeck.position.y = 0.16; fanGrp.add(fanNeck);
  const fanBlades = new THREE.Group(); fanBlades.position.set(0, 0.34, 0.02);
  for (let b = 0; b < 3; b++) {
    const bl = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.19, 0.018), mat(0x94a3b8));
    bl.rotation.z = (b * Math.PI * 2) / 3;
    bl.position.set(Math.sin(-bl.rotation.z) * 0.09, Math.cos(-bl.rotation.z) * 0.09, 0);
    fanBlades.add(bl);
  }
  fanGrp.add(fanBlades);
  const fanCage = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.022, 8, 18), mat(0x334155));
  fanCage.position.set(0, 0.34, 0.02); fanGrp.add(fanCage);
  desk.add(fanGrp);
  grp.add(desk);

  // Movable Swivel Chair (director rolls it aside whenever guard is standing!)
  const chair = new THREE.Group(); chair.position.set(-2.30, 0, 0.25);
  const chairPost = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.46, 8), metalMat);
  chairPost.position.y = 0.23; chair.add(chairPost);
  const chairFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.30, 0.05, 10), mat(0x1e293b));
  chairFoot.position.y = 0.025; chair.add(chairFoot);
  addBox(chair, 0.66, 0.09, 0.60, mat(0x1e293b), 0, 0.505, 0);
  addBox(chair, 0.64, 0.72, 0.09, mat(0x1e293b), 0, 0.91, -0.26);
  grp.add(chair);

  // Trash can cleanly grounded
  const trash = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.17, 0.46, 12), metalMat);
  trash.position.set(-2.65, 0.23, -1.45); trash.castShadow = true; grp.add(trash);

  const warmDesk = new THREE.PointLight(0xffd27d, 16, 14); warmDesk.position.set(-0.3, 2.35, 0.2); grp.add(warmDesk);
  const coolHall = new THREE.PointLight(0x818cf8, 12, 18); coolHall.position.set(0, 3.6, -7.2); grp.add(coolHall);
  const redAlert = new THREE.PointLight(0xff1e2d, 0, 18); redAlert.position.set(0, 3.8, -0.8); grp.add(redAlert);

  // Soft TOI-style practical light spill pools on floor & desktop!
  addFloorGlow(grp, -0.45, -1.55, 1.35, 'rgba(255, 206, 102, 0.28)', 1.036);
  addFloorGlow(grp, -0.60, 0.35, 2.55, 'rgba(255, 210, 125, 0.16)', 0.012);
  addFloorGlow(grp, -1.35, -0.95, 1.75, 'rgba(56, 189, 248, 0.15)', 0.013);
  addFloorGlow(grp, 0.0, -7.0, 2.8, 'rgba(129, 140, 248, 0.18)', 0.012);

  grp.userData = { fanBlades, stickyGrp, redAlert, warmDesk, chair, updateClock };
  return grp;
}

// ============================================================================
// 2. HALLWAY CORRIDOR (NEW! Long Dramatic FNAF Corridor for Chases & Standoffs)
// ============================================================================
export function createHallwayCorridorSetV3() {
  const grp = new THREE.Group();
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 26),
    mat(0xffffff, { map: makeCheckeredTileTex('#4f4770', '#1b172e', 5, 22), roughness: 0.30, metalness: 0.16 })
  );
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, -4.0); floor.receiveShadow = true; grp.add(floor);

  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 26), mat(0x161228));
  ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 4.42, -4.0); grp.add(ceil);

  const wMat = mat(0xffffff, { map: makeFnafWallTex(8, '#2d244a', '#201938'), roughness: 0.8 });
  addBox(grp, 0.40, 4.40, 26, wMat, -2.80, 2.20, -4.0);
  addBox(grp, 0.40, 4.40, 26, wMat,  2.80, 2.20, -4.0);
  addBox(grp, 6.00, 4.40, 0.40, mat(0x120e21), 0, 2.20, -17.20);

  const lamps = [];
  for (let z = 3.0; z >= -13.0; z -= 4.0) {
    const fix = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.08, 0.32), new THREE.MeshBasicMaterial({ color: 0xe0e7ff }));
    fix.position.set(0, 4.34, z); grp.add(fix);
    const pl = new THREE.PointLight(0x93c5fd, 12, 12); pl.position.set(0, 3.8, z); grp.add(pl);
    addFloorGlow(grp, 0, z, 2.25, 'rgba(147, 197, 253, 0.16)', 0.012);
    lamps.push(pl);
  }

  // Party Room doors & posters proud of walls at x = +/-2.56
  for (const [pz, title] of [[-1.5, 'PARTY!'], [-7.5, 'RULES'], [-12.0, 'FUN!']]) {
    const p = new THREE.Mesh(
      new THREE.PlaneGeometry(1.10, 1.44),
      mat(0xffffff, { map: makePosterTex(title, 'FREDDY FAZBEAR', '#231d3d', '#fde047', '#b45309'), polygonOffset: true, polygonOffsetFactor: -1 })
    );
    p.position.set(-2.56, 2.45, pz); p.rotation.y = Math.PI / 2; grp.add(p);
  }
  for (const dz of [-3.5, -9.5]) {
    addBox(grp, 0.14, 2.85, 1.65, mat(0x334155, { metalness: 0.55 }), 2.53, 1.425, dz);
  }
  grp.userData = { lamps };
  return grp;
}

// ============================================================================
// 3. DINING AREA (ZERO TABLE/RUNNER OVERLAP, ARCADE CABINETS, BALLOONS)
// ============================================================================
export function createDiningSetV3() {
  const grp = new THREE.Group();
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(36, 16),
    mat(0xffffff, { map: makeCheckeredTileTex('#4f466e', '#1d1930', 16, 8), roughness: 0.30, metalness: 0.15 })
  );
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; grp.add(floor);
  addBox(grp, 36, 5.0, 0.40, mat(0xffffff, { map: makeFnafWallTex(10, '#302750', '#231c3d') }), 0, 2.5, -4.40);

  const arcColors = [['FOXY RUN', 0xdc2626, '#0f172a', '#ef4444'], ['PIZZA!', 0x2563eb, '#0c192c', '#38bdf8'], ['CHICA', 0xca8a04, '#1c1917', '#fde047'], ['BONNIE', 0x7c3aed, '#1e1b4b', '#c084fc']];
  for (let i = 0; i < 6; i++) {
    const [title, cabCol, sbg, sfg] = arcColors[i % arcColors.length];
    const cab = new THREE.Group(); cab.position.set(-9.5 + i * 3.8, 0, -3.72);
    addBox(cab, 0.96, 2.04, 0.84, mat(cabCol, { roughness: 0.38 }), 0, 1.02, 0);
    // Screen cleanly proud of front face (0.42 -> 0.445)
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.62), new THREE.MeshBasicMaterial({ map: makeArcadeScreenTex(title, sbg, sfg) }));
    scr.position.set(0, 1.38, 0.445); cab.add(scr);
    // Marquee cleanly proud in front of cabinet (z = 0.47, d = 0.08 -> 0.43..0.51)
    const marq = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.22, 0.08), new THREE.MeshBasicMaterial({ color: sfg }));
    marq.position.set(0, 1.88, 0.47); cab.add(marq);
    grp.add(cab);
  }

  const pipeMat = mat(0x64748b, { metalness: 0.7, roughness: 0.3 });
  for (const pz of [-2.2, 0.2, 2.0]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.10, 36, 10), pipeMat);
    p.rotation.z = Math.PI / 2; p.position.set(0, 4.1, pz); grp.add(p);
  }
  for (let lx = -8; lx <= 8; lx += 5.3) {
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.9, 6), mat(0x1e293b));
    cord.position.set(lx, 4.25, -0.8); grp.add(cord);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.36, 14), mat(0xdc2626)); shade.position.set(lx, 3.65, -0.8); grp.add(shade);
    const pl = new THREE.PointLight(0xffe0a3, 14, 13); pl.position.set(lx, 3.3, -0.8); grp.add(pl);
  }

  const bCols = [0xef4444, 0xfacc15, 0x38bdf8, 0xec4899, 0x22c55e];
  const balloons = [];
  for (let i = -2; i <= 2; i++) {
    const tx = i * 4.4;
    const tbl = new THREE.Group(); tbl.position.set(tx, 0, -1.95);
    // Tabletop y = 0.85..0.97 (center 0.91, h=0.12)
    addBox(tbl, 2.24, 0.12, 1.28, mat(0xf8fafc), 0, 0.91, 0);
    // Red runner strictly ABOVE tabletop (y = 0.97..0.99, zero overlap!)
    addBox(tbl, 2.26, 0.02, 0.44, mat(0xdc2626), 0, 0.98, 0);
    // Legs strictly BELOW tabletop (y = 0..0.85)
    for (const lx of [-0.95, 0.95]) for (const lz of [-0.50, 0.50]) addBox(tbl, 0.09, 0.85, 0.09, pipeMat, lx, 0.425, lz);
    // Chairs with non-overlapping seat (y=0.46..0.54) and backrest (y=0.54..1.04)
    for (const cx of [-0.62, 0.62]) for (const cz of [-0.88, 0.88]) {
      addBox(tbl, 0.44, 0.08, 0.44, mat(0xb91c1c), cx, 0.50, cz);
      addBox(tbl, 0.44, 0.50, 0.08, mat(0x991b1b), cx, 0.79, cz + (cz > 0 ? 0.18 : -0.18));
      addBox(tbl, 0.07, 0.46, 0.07, pipeMat, cx, 0.23, cz);
    }
    const pizza = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.035, 14), mat(0xf59e0b));
    pizza.position.set(0, 1.01, 0); tbl.add(pizza);
    for (let b = 0; b < 3; b++) {
      const bMesh = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), mat(bCols[(i + 3 + b) % bCols.length], { roughness: 0.22 }));
      bMesh.scale.set(0.92, 1.15, 0.92); bMesh.position.set(tx + 0.9 + (b - 1) * 0.25, 2.35 + (b % 2) * 0.25, -1.95 + (b - 1) * 0.18);
      bMesh.castShadow = true; grp.add(bMesh); balloons.push(bMesh);
    }
    grp.add(tbl);
  }
  grp.userData = { balloons };
  return grp;
}

// ============================================================================
// 4. PARTS & SERVICE (ZERO OVERLAP)
// ============================================================================
export function createPartsServiceSetV3() {
  const grp = new THREE.Group();
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 14),
    mat(0xffffff, { map: makeCheckeredTileTex('#2c2a3a', '#161522', 8, 8), roughness: 0.55 })
  );
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; grp.add(floor);
  addBox(grp, 14, 4.80, 0.40, mat(0x222230, { roughness: 0.85 }), 0, 2.40, -3.60);
  const steelMat = mat(0x64748b, { metalness: 0.7, roughness: 0.35 });
  // Shelving unit with non-overlapping posts and shelf boards
  for (const px of [-4.45, -1.75]) addBox(grp, 0.10, 2.60, 0.80, steelMat, px, 1.30, -2.80);
  for (const sy of [1.0, 2.1]) {
    addBox(grp, 2.60, 0.08, 0.80, steelMat, -3.10, sy, -2.80);
    for (const hx of [-3.75, -2.45]) {
      const h = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), mat(0x94a3b8, { metalness: 0.5 }));
      h.position.set(hx, sy + 0.28, -2.80); grp.add(h);
    }
  }
  // Breaker box strictly proud of wall (-3.40 -> -3.22)
  addBox(grp, 1.05, 1.45, 0.30, mat(0x334155, { metalness: 0.6 }), -0.5, 1.9, -3.24);
  addBox(grp, 0.18, 0.46, 0.12, mat(0xdc2626, { emissive: 0x991b1b, emissiveIntensity: 0.8 }), -0.5, 1.9, -3.02);
  // Steel door & red exit sign cleanly proud of wall
  addBox(grp, 1.95, 3.20, 0.20, steelMat, 2.40, 1.60, -3.29);
  const ex = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.30, 0.14), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
  ex.position.set(2.40, 3.48, -3.32); grp.add(ex);
  const redL = new THREE.PointLight(0xef4444, 11, 13); redL.position.set(2.4, 3.2, -1.8); grp.add(redL);
  const coolL = new THREE.PointLight(0x93c5fd, 13, 16); coolL.position.set(-1.5, 3.6, 1.5); grp.add(coolL);
  return grp;
}

// ============================================================================
// 5. PRIZE CORNER (ZERO GIFT-BOX CORNER/RIBBON Z-FIGHTING!)
// ============================================================================
export function createPrizeSetV3() {
  const grp = new THREE.Group();
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 14),
    mat(0xffffff, { map: makeCheckeredTileTex('#3b3263', '#191433', 8, 8), roughness: 0.36 })
  );
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; grp.add(floor);
  addBox(grp, 14, 5.2, 0.40, mat(0xffffff, { map: makeFnafWallTex(5, '#1e1945', '#2a1f52') }), 0, 2.6, -3.60);

  const woodMat = mat(0x78350f, { roughness: 0.65 });
  const plushCols = [0x9a6332, 0x4338ca, 0xfacc15, 0xdc2626, 0x38bdf8, 0xec4899];
  const shelfGrp = new THREE.Group(); shelfGrp.position.set(-2.35, 0, -2.95);
  addBox(shelfGrp, 3.40, 3.40, 0.10, mat(0x451a03), 0, 1.70, -0.40);
  for (const sy of [0.95, 1.85, 2.75]) {
    addBox(shelfGrp, 3.40, 0.10, 0.70, woodMat, 0, sy, 0);
    for (let pi = 0; pi < 5; pi++) {
      const px = -1.25 + pi * 0.62; const pCol = plushCols[(pi + Math.round(sy * 3)) % plushCols.length];
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), mat(pCol)); b.position.set(px, sy + 0.23, 0.05); shelfGrp.add(b);
      const h = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), mat(pCol)); h.position.set(px, sy + 0.50, 0.05); shelfGrp.add(h);
    }
  }
  grp.add(shelfGrp);

  const starMat = mat(0xfde047, { emissive: 0xfacc15, emissiveIntensity: 1.5 });
  for (let i = 0; i < 9; i++) {
    const sx = -3.8 + i * 1.0, sy = 3.25 + (i % 3) * 0.32, sz = -2.2 + (i % 2) * 1.4;
    const str = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 5.2 - sy, 4), mat(0xe2e8f0));
    str.position.set(sx, (5.2 + sy) * 0.5, sz); grp.add(str);
    const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.17, 0), starMat); st.position.set(sx, sy, sz); grp.add(st);
  }

  // Strictly non-overlapping Puppet Gift Box + Exterior Ribbon Strips!
  const gift = new THREE.Group(); gift.position.set(1.65, 0, -1.10);
  const pMat = mat(0x7c3aed, { roughness: 0.42 }), rMat = mat(0xf8fafc, { roughness: 0.35 });
  // Front & back walls: full width 1.80, thickness 0.12 at z = +/-0.84
  addBox(gift, 1.80, 1.48, 0.12, pMat, 0, 0.74, -0.84);
  addBox(gift, 1.80, 1.48, 0.12, pMat, 0, 0.74,  0.84);
  // Left & right walls: fit strictly BETWEEN front/back (depth 1.56!) -> ZERO corner overlap!
  addBox(gift, 0.12, 1.48, 1.56, pMat, -0.84, 0.74, 0);
  addBox(gift, 0.12, 1.48, 1.56, pMat,  0.84, 0.74, 0);
  // Non-overlapping exterior white ribbon bands proud by 0.02m!
  addBox(gift, 0.32, 1.48, 0.03, rMat, 0, 0.74,  0.915);
  addBox(gift, 0.32, 1.48, 0.03, rMat, 0, 0.74, -0.915);
  addBox(gift, 0.03, 1.48, 0.32, rMat, -0.915, 0.74, 0);
  addBox(gift, 0.03, 1.48, 0.32, rMat,  0.915, 0.74, 0);
  addBox(gift, 1.84, 0.24, 0.025, rMat, 0, 0.76,  0.93);
  addBox(gift, 0.025, 0.24, 1.84, rMat, -0.93, 0.76, 0);
  addBox(gift, 0.025, 0.24, 1.84, rMat,  0.93, 0.76, 0);
  const lidPivot = new THREE.Group(); lidPivot.position.set(0, 1.50, -0.90);
  addBox(lidPivot, 1.96, 0.22, 1.96, mat(0x8b5cf6), 0, 0.11, 0.90); lidPivot.rotation.x = -1.25; gift.add(lidPivot);
  grp.add(gift);

  // Music Box table cleanly stacked
  addBox(grp, 0.96, 0.88, 0.92, mat(0x5c2c0c), -0.35, 0.44, -0.85);
  addBox(grp, 0.68, 0.44, 0.56, mat(0x92400e), -0.35, 1.10, -0.85);
  const gear = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.045, 8, 14), mat(0xfacc15, { metalness: 0.85, emissive: 0xd97706, emissiveIntensity: 0.9 }));
  gear.position.set(-0.35, 1.12, -0.53); grp.add(gear);

  const notes = [];
  for (let i = 0; i < 8; i++) { const o = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), starMat); grp.add(o); notes.push(o); }
  const warmMusic = new THREE.PointLight(0xfde047, 16, 12); warmMusic.position.set(-0.3, 2.2, 0.2); grp.add(warmMusic);
  const purpFill = new THREE.PointLight(0xa78bfa, 12, 16); purpFill.position.set(2.2, 3.6, 1.8); grp.add(purpFill);
  grp.userData = { gear, notes, lidPivot };
  return grp;
}

// ============================================================================
// 6. VENT SHAFT (NEW! Claustrophobic Metallic Air Vent with Spinning Fan!)
// ============================================================================
export function createVentShaftSetV3() {
  const grp = new THREE.Group();
  const vMat = mat(0xffffff, { map: makeMetalVentTex(8, 2), metalness: 0.65, roughness: 0.42 });
  // Strictly non-overlapping square vent duct: interior 2.8 wide x 2.6 tall
  addBox(grp, 2.80, 0.20, 18, vMat,  0.00, -0.10, -4.0); // floor top at y=0
  addBox(grp, 2.80, 0.20, 18, vMat,  0.00,  2.70, -4.0); // ceiling bottom at y=2.60
  addBox(grp, 0.20, 2.60, 18, vMat, -1.50,  1.30, -4.0); // left inner face x=-1.40
  addBox(grp, 0.20, 2.60, 18, vMat,  1.50,  1.30, -4.0); // right inner face x=+1.40
  addBox(grp, 3.20, 3.00, 0.30, mat(0x0b0f19), 0, 1.30, -13.15);

  // Overhead red emergency strips
  for (let z = 1.0; z >= -10.0; z -= 3.5) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.06, 0.16), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    strip.position.set(0, 2.56, z); grp.add(strip);
    const pl = new THREE.PointLight(0xf87171, 8, 8); pl.position.set(0, 2.25, z); grp.add(pl);
  }
  // Distant exhaust fan
  const ventFan = new THREE.Group(); ventFan.position.set(0, 1.30, -11.5);
  for (let i = 0; i < 4; i++) {
    const bl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.05, 0.06), mat(0x475569, { metalness: 0.8 }));
    bl.rotation.z = (i * Math.PI) / 2;
    bl.position.set(Math.sin(-bl.rotation.z) * 0.52, Math.cos(-bl.rotation.z) * 0.52, 0);
    ventFan.add(bl);
  }
  grp.add(ventFan);
  grp.userData = { ventFan };
  return grp;
}

// ============================================================================
// 7. SUNRISE EXIT (ZERO BRICK OVERLAP!)
// ============================================================================
export function createSunriseExitSetV3() {
  const grp = new THREE.Group();
  const skyCv = document.createElement('canvas'); skyCv.width = 512; skyCv.height = 512;
  const sc = skyCv.getContext('2d');
  const sg = sc.createLinearGradient(0, 0, 0, 512);
  sg.addColorStop(0.0, '#1d4ed8'); sg.addColorStop(0.45, '#f97316'); sg.addColorStop(0.80, '#fde047'); sg.addColorStop(1.0, '#fef9c3');
  sc.fillStyle = sg; sc.fillRect(0, 0, 512, 512);
  const skyTex = new THREE.CanvasTexture(skyCv); skyTex.colorSpace = THREE.SRGBColorSpace;
  grp.add(new THREE.Mesh(new THREE.SphereGeometry(42, 24, 16), new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide })));

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 40),
    mat(0xffffff, { map: makeCheckeredTileTex('#cbd5e1', '#94a3b8', 12, 12), roughness: 0.72 })
  );
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; grp.add(ground);

  // Strictly non-overlapping brick doorway pillars (y = 0..3.40) and lintel (y = 3.40..4.60)
  const brick = mat(0xffffff, { map: makeBrickTex('#9a4e3c', '#693429', 3, 3) });
  addBox(grp, 3.40, 3.40, 0.90, brick, -3.20, 1.70, 0.30);
  addBox(grp, 3.40, 3.40, 0.90, brick,  3.20, 1.70, 0.30);
  addBox(grp, 9.80, 1.20, 0.96, brick,  0.00, 4.00, 0.30);

  const sunBall = new THREE.Mesh(new THREE.SphereGeometry(2.8, 22, 16), new THREE.MeshBasicMaterial({ color: 0xfffbeb }));
  sunBall.position.set(0, 2.6, -16); grp.add(sunBall);

  const confetti = [];
  const cols = [0xef4444, 0xfacc15, 0x38bdf8, 0x4ade80, 0xec4899, 0xa855f7];
  for (let i = 0; i < 60; i++) {
    const cm = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.09), new THREE.MeshBasicMaterial({ color: cols[i % cols.length], side: THREE.DoubleSide }));
    cm.userData = { x: ((i * 1.73) % 8.0) - 4.0, y0: (i * 0.43) % 5.0, z: ((i * 1.19) % 5.0) - 2.5, sp: 0.9 + (i % 4) * 0.35 };
    grp.add(cm); confetti.push(cm);
  }
  grp.userData = { confetti };
  return grp;
}

// ============================================================================
// 8. BUS STOP (ZERO ROAD/CURB/GRASS/GLASS OVERLAP + ANIMATED CITY BUS!)
// ============================================================================
export function createBusStopSetV3() {
  const grp = new THREE.Group();
  const skyCv = document.createElement('canvas'); skyCv.width = 512; skyCv.height = 512;
  const sc = skyCv.getContext('2d');
  const sg = sc.createLinearGradient(0, 0, 0, 512);
  sg.addColorStop(0.0, '#2563eb'); sg.addColorStop(0.35, '#60a5fa'); sg.addColorStop(0.62, '#fb923c'); sg.addColorStop(0.82, '#fde047'); sg.addColorStop(1.0, '#fef08a');
  sc.fillStyle = sg; sc.fillRect(0, 0, 512, 512);
  const skyTex = new THREE.CanvasTexture(skyCv); skyTex.colorSpace = THREE.SRGBColorSpace;
  grp.add(new THREE.Mesh(new THREE.SphereGeometry(42, 24, 16), new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide })));

  const cloudMat = mat(0xfff7ed, { emissive: 0xffedd5, emissiveIntensity: 0.35, roughness: 0.9 });
  for (const [cx, cy, cz, s] of [[-9, 9, -22, 1.3], [6, 10.5, -24, 1.6], [16, 8.5, -20, 1.1]]) {
    const cg = new THREE.Group(); cg.position.set(cx, cy, cz); cg.scale.setScalar(s);
    for (const [ox, oy, r] of [[0, 0, 1.4], [-1.3, -0.2, 1.0], [1.4, -0.15, 1.1], [0.4, 0.5, 1.0]]) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), cloudMat); puff.position.set(ox, oy, 0); cg.add(puff);
    }
    grp.add(cg);
  }

  // Strictly non-overlapping ground bands:
  // Road: z = +0.16..+10.16 (d=10, center +5.16)
  const roadCv = document.createElement('canvas'); roadCv.width = 512; roadCv.height = 512;
  const rc = roadCv.getContext('2d'); rc.fillStyle = '#333a47'; rc.fillRect(0, 0, 512, 512);
  rc.fillStyle = '#f8fafc'; for (let x = 20; x < 512; x += 128) rc.fillRect(x, 246, 72, 18);
  const roadTex = new THREE.CanvasTexture(roadCv); roadTex.colorSpace = THREE.SRGBColorSpace; roadTex.wrapS = THREE.RepeatWrapping; roadTex.repeat.set(6, 1);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(44, 10), mat(0xffffff, { map: roadTex, roughness: 0.85 }));
  road.rotation.x = -Math.PI / 2; road.position.set(0, 0, 5.16); road.receiveShadow = true; grp.add(road);

  // Yellow curb: z = -0.08..+0.16 (d=0.24, center +0.04, y=0..0.24)
  addBox(grp, 44, 0.24, 0.24, mat(0xeab308), 0, 0.12, 0.04);
  // Sidewalk: z = -6.08..-0.08 (d=6.0, center -3.08, y=0..0.22)
  addBox(grp, 44, 0.22, 6.0, mat(0xffffff, { map: makeCheckeredTileTex('#cbd5e1', '#b6c2d1', 14, 3), roughness: 0.78 }), 0, 0.11, -3.08);
  // Grass strictly behind sidewalk: z = -24.08..-6.08 (d=18, center -15.08, y=0.05)
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(44, 18), mat(0x4d9c3a, { roughness: 0.88 }));
  grass.rotation.x = -Math.PI / 2; grass.position.set(0, 0.05, -15.08); grass.receiveShadow = true; grp.add(grass);

  const trunkMat = mat(0x713f12), leafCols = [0x22c55e, 0x16a34a, 0x15803d];
  for (const [tx, tz, sc] of [[-7.2, -7.8, 1.2], [-3.8, -9.2, 1.0], [5.8, -8.0, 1.35], [9.5, -7.4, 1.1]]) {
    const tr = new THREE.Group(); tr.position.set(tx, 0, tz); tr.scale.setScalar(sc);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 2.6, 10), trunkMat); trunk.position.y = 1.3; trunk.castShadow = true; tr.add(trunk);
    for (let li = 0; li < 3; li++) {
      const fol = new THREE.Mesh(new THREE.SphereGeometry(1.15 - li * 0.18, 12, 10), mat(leafCols[li % leafCols.length]));
      fol.position.set((li - 1) * 0.45, 2.8 + (li % 2) * 0.55, (li - 1) * 0.2); fol.castShadow = true; tr.add(fol);
    }
    grp.add(tr);
  }

  const brickMat = mat(0xffffff, { map: makeBrickTex('#a85540', '#70382b', 4, 3) });
  addBox(grp, 7.6, 5.4, 4.2, brickMat, -9.8, 2.7, -12.5);
  addBox(grp, 6.4, 4.6, 4.2, mat(0xffffff, { map: makeBrickTex('#c79263', '#8c6342', 3, 2) }), 9.2, 2.3, -13.2);

  // Bus shelter — non-overlapping posts (y = 0.22..3.20), roof (y = 3.20..3.40), accent strip (y = 3.40..3.48)
  const steelMat = mat(0x1e293b, { metalness: 0.65, roughness: 0.35 });
  addBox(grp, 5.8, 0.20, 2.35, steelMat, 0.35, 3.30, -2.35);
  addBox(grp, 5.9, 0.08, 2.45, mat(0x38bdf8), 0.35, 3.44, -2.35);
  for (const px of [-2.35, 0.25, 3.05]) addBox(grp, 0.14, 2.98, 0.14, steelMat, px, 1.71, -3.25);
  // Glass fits strictly BETWEEN posts (-2.28..+0.18 -> w=2.44)
  addBox(grp, 2.44, 2.60, 0.05, mat(0xe0f2fe, { transparent: true, opacity: 0.26 }), -1.05, 1.85, -3.25);
  addBox(grp, 2.25, 0.12, 0.65, mat(0xb45309), -1.05, 0.72, -2.65);
  addBox(grp, 2.25, 0.45, 0.10, mat(0xb45309), -1.05, 1.15, -2.96);

  // Glowing Fazbear's Fright Lightbox (frame at -3.14, poster cleanly proud at -3.01)
  addBox(grp, 1.82, 2.24, 0.22, mat(0x141a0f), 1.68, 1.85, -3.14);
  const poster = new THREE.Mesh(new THREE.PlaneGeometry(1.66, 2.08), new THREE.MeshBasicMaterial({ map: makeFazbearsFrightTex() }));
  poster.position.set(1.68, 1.85, -3.01); grp.add(poster);

  addBox(grp, 0.14, 5.2, 0.14, steelMat, -3.45, 2.82, -0.75);
  const bin = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.22, 0.78, 12), mat(0x15803d)); bin.position.set(-3.15, 0.61, -2.15); bin.castShadow = true; grp.add(bin);
  const posterGlow = new THREE.PointLight(0x84cc16, 7.5, 7); posterGlow.position.set(1.68, 1.85, -2.0); grp.add(posterGlow);

  grp.userData = {};
  return grp;
}
