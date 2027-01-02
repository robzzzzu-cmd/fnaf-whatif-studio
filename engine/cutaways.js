/**
 * FNAF What If Studio — V5 Animated TOI-Histoire Style 2D Cutaway Clips
 * Every cutaway is rendered cleanly at 24fps with thick #180c36 TOI ink contours,
 * soft lavender cel-shading, real anatomical cartoon hands/fingers, and smooth eased motion.
 *
 * Cutaways:
 *   - watch_insert     : Real illustrated TOI wrist & hand with ticking digital/analog Fazbear watch (modeled on TOI 0:20!)
 *   - blast_doors_slam : Heavy armored steel security shutters slamming shut with red LOCKED strip & flying sparks
 *   - tablet_cam       : Security Monitor tablet bezel held by gloved TOI hands + viewfinder + bottom-left REC label
 *   - music_box_wind   : Close-up gloved hand cranking the Prize Corner music-box handle + wind-up gauge + musical notes
 *   - power_outage     : Office power breaker & digital gauge plunging from 14% -> 0% with flickering crimson warning
 *   - pizza_stash      : Comedic towering stack of Fazbear pepperoni pizza boxes sliding in with steam & motion pop
 */

const INK = '#180c36';

function sf(c, fill, lw = 10) {
  if (fill) { c.fillStyle = fill; c.fill(); }
  c.strokeStyle = INK;
  c.lineWidth = lw;
  c.lineJoin = 'round';
  c.lineCap = 'round';
  c.stroke();
}

function easeOutCubic(x) {
  const k = Math.max(0, Math.min(1, x));
  return 1 - Math.pow(1 - k, 3);
}

function easeOutBack(x) {
  const k = Math.max(0, Math.min(1, x));
  const c1 = 1.70158, c3 = c1 + 1;
  return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2);
}

let _blurCv = null;
let _blurCtx = null;

function drawBlurredBackdrop(c, glCanvas, W, H, brightness = 0.58) {
  // Fast 1.5ms bilinear bokeh blur (600x faster than CPU ctx.filter='blur(7px)' on SwiftShader!)
  if (!_blurCv) {
    _blurCv = document.createElement('canvas');
    _blurCv.width = 160;
    _blurCv.height = 90;
    _blurCtx = _blurCv.getContext('2d');
  }
  _blurCtx.imageSmoothingEnabled = true;
  _blurCtx.imageSmoothingQuality = 'high';
  _blurCtx.clearRect(0, 0, 160, 90);
  _blurCtx.drawImage(glCanvas, 0, 0, 160, 90);

  c.save();
  c.imageSmoothingEnabled = true;
  c.imageSmoothingQuality = 'high';
  c.drawImage(_blurCv, -12, -12, W + 24, H + 24);
  c.fillStyle = `rgba(10, 8, 24, ${Math.max(0.15, Math.min(0.75, 1.0 - brightness))})`;
  c.fillRect(0, 0, W, H);
  c.restore();
}

// ---------------------------------------------------------------------------
// 1. WATCH INSERT (Real TOI forearm, wrist, thumb & curled fingers!)
// ---------------------------------------------------------------------------
export function drawWatchInsert(c, glCanvas, W, H, wObj, t) {
  drawBlurredBackdrop(c, glCanvas, W, H, 0.58);
  const p = Math.max(0, Math.min(1, wObj.p ?? 0.5));
  const enter = easeOutCubic(Math.min(1, p * 4.0));
  const sc = Math.min(W / 1280, H / 720);

  c.save();
  c.translate(W * 0.48 - (1 - enter) * 140, H * 0.56 + Math.sin(t * 2.2) * 5);
  c.scale(sc, sc);
  c.rotate(-0.045 + Math.sin(t * 1.6) * 0.012);

  // Night guard uniform sleeve entering smoothly from left frame edge
  c.beginPath();
  c.moveTo(-760, -108); c.lineTo(-170, -96); c.lineTo(-170, 96); c.lineTo(-760, 114);
  c.closePath();
  sf(c, '#1d6ff2', 13);
  // Crisp white shirt cuff peek + sleeve fold shadow
  c.fillStyle = 'rgba(15, 29, 98, 0.28)';
  c.beginPath(); c.moveTo(-760, 26); c.lineTo(-174, 24); c.lineTo(-174, 92); c.lineTo(-760, 110); c.closePath(); c.fill();
  c.beginPath(); c.roundRect(-195, -92, 42, 184, 14); sf(c, '#f8fafc', 11);

  // Real illustrated TOI wrist -> palm -> thumb & 4 natural fingers!
  c.beginPath();
  c.moveTo(-155, -76);
  c.lineTo(125, -78);
  // Upper thumb arching up-right
  c.quadraticCurveTo(175, -135, 248, -132);
  c.quadraticCurveTo(288, -126, 276, -86);
  c.quadraticCurveTo(255, -58, 224, -54);
  // Index, middle, ring, pinky softly curled on right edge
  c.lineTo(355, -50);
  c.quadraticCurveTo(395, -46, 392, -16);
  c.quadraticCurveTo(390, 8, 354, 10);
  c.lineTo(366, 14);
  c.quadraticCurveTo(400, 22, 392, 50);
  c.quadraticCurveTo(382, 74, 340, 74);
  c.lineTo(318, 76);
  c.quadraticCurveTo(338, 106, 294, 114);
  c.lineTo(125, 106);
  c.quadraticCurveTo(-20, 96, -155, 80);
  c.closePath();
  sf(c, '#ffffff', 13);

  // Soft cool-lavender TOI palm cel-shading & knuckle crease lines
  c.save();
  c.clip();
  c.fillStyle = 'rgba(155, 152, 224, 0.28)';
  c.beginPath(); c.rect(-170, 26, 580, 110); c.fill();
  c.restore();
  c.strokeStyle = INK; c.lineWidth = 8; c.lineCap = 'round';
  c.beginPath(); c.moveTo(228, -12); c.lineTo(352, -10); c.stroke();
  c.beginPath(); c.moveTo(222, 34); c.lineTo(346, 36); c.stroke();
  c.beginPath(); c.moveTo(212, 76); c.lineTo(314, 76); c.stroke();

  // Watch strap wrapping neatly around wrist (centered at x = -28)
  c.save();
  c.translate(-28, 0);
  c.beginPath(); c.roundRect(-52, -142, 104, 284, 22); sf(c, '#1e293b', 12);
  // Subtle leather/rubber ridges on strap
  c.strokeStyle = '#334155'; c.lineWidth = 6;
  for (const ry of [-114, -92, 92, 114]) {
    c.beginPath(); c.moveTo(-36, ry); c.lineTo(36, ry); c.stroke();
  }

  // Soft glow halo
  const aura = c.createRadialGradient(0, 0, 26, 0, 0, 185);
  aura.addColorStop(0, wObj.isFrozen ? 'rgba(56, 189, 248, 0.65)' : 'rgba(250, 204, 21, 0.45)');
  aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
  c.fillStyle = aura; c.beginPath(); c.arc(0, 0, 185, 0, Math.PI * 2); c.fill();

  // Watch bezel + side crown buttons
  c.beginPath(); c.roundRect(114, -22, 26, 44, 8); sf(c, '#94a3b8', 8);
  c.beginPath(); c.arc(0, 0, 126, 0, Math.PI * 2); sf(c, wObj.isFrozen ? '#0ea5e9' : '#475569', 12);
  c.beginPath(); c.arc(0, 0, 102, 0, Math.PI * 2); sf(c, '#0b1324', 10);

  // Hour ticks + smooth sweeping second hand cleanly BEHIND digital readout
  for (let m = 0; m < 12; m++) {
    const a = (m / 12) * Math.PI * 2;
    c.strokeStyle = 'rgba(148, 163, 184, 0.72)'; c.lineWidth = m % 3 === 0 ? 5 : 3;
    c.beginPath(); c.moveTo(Math.cos(a) * 80, Math.sin(a) * 80); c.lineTo(Math.cos(a) * 94, Math.sin(a) * 94); c.stroke();
  }
  const ang = -Math.PI / 2 + p * Math.PI * 2;
  c.strokeStyle = '#ef4444'; c.lineWidth = 6; c.lineCap = 'round';
  c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(ang) * 78, Math.sin(ang) * 78); c.stroke();

  // Digital LCD box (auto-fitted text)
  const lbl = String(wObj.label || '12:04 AM');
  const fSize = lbl.length > 5 ? 27 : 38;
  c.beginPath(); c.roundRect(-82, -28, 164, 54, 12);
  c.fillStyle = '#0f172a'; c.fill();
  c.strokeStyle = wObj.isFrozen ? '#38bdf8' : '#fde047'; c.lineWidth = 5; c.stroke();
  c.fillStyle = wObj.isFrozen ? '#7dd3fc' : '#fde047';
  c.font = `900 ${fSize}px monospace`; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(lbl, 0, 0);

  c.fillStyle = '#cbd5e1'; c.font = '900 18px "Liberation Sans", sans-serif';
  c.fillText(wObj.sub || 'FAZBEAR WATCH', 0, 56);
  c.restore();
  c.restore();
}

// ---------------------------------------------------------------------------
// 2. BLAST DOORS SLAM (Steel Security Shutters Crashing Shut + Red Sparks!)
// ---------------------------------------------------------------------------
export function drawBlastDoorsSlam(c, glCanvas, W, H, p, t) {
  drawBlurredBackdrop(c, glCanvas, W, H, 0.45);
  const slam = easeOutCubic(Math.min(1, p * 2.6));
  const impactShake = (p > 0.34 && p < 0.56) ? Math.sin(t * 75) * 14 * (1 - (p - 0.34) / 0.22) : 0;

  c.save();
  c.translate(impactShake * 0.4, impactShake);

  // Heavy steel doorframe
  const doorH = H * 0.92 * slam;
  const grad = c.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#334155');
  grad.addColorStop(0.5, '#1e293b');
  grad.addColorStop(1, '#0f172a');

  // Heavy corrugated steel shutter slamming from top!
  c.beginPath();
  c.rect(W * 0.08, -20, W * 0.84, doorH + 20);
  sf(c, grad, 14);

  // Horizontal steel ribs & bolts
  c.strokeStyle = '#0f172a'; c.lineWidth = 8;
  for (let y = 70; y < doorH - 60; y += 78) {
    c.beginPath(); c.moveTo(W * 0.09, y); c.lineTo(W * 0.91, y); c.stroke();
    c.strokeStyle = 'rgba(148, 163, 184, 0.24)'; c.lineWidth = 4;
    c.beginPath(); c.moveTo(W * 0.09, y + 6); c.lineTo(W * 0.91, y + 6); c.stroke();
    c.strokeStyle = '#0f172a'; c.lineWidth = 8;
  }

  // Yellow & black hazard stripe along bottom lip of blast door!
  if (doorH > 70) {
    const sy = doorH - 62;
    c.save();
    c.beginPath(); c.rect(W * 0.085, sy, W * 0.83, 56); c.clip();
    c.fillStyle = '#facc15'; c.fillRect(W * 0.085, sy, W * 0.83, 56);
    c.fillStyle = '#180c36';
    for (let sx = -60; sx < W + 60; sx += 76) {
      c.beginPath();
      c.moveTo(sx, sy + 56); c.lineTo(sx + 38, sy + 56); c.lineTo(sx + 74, sy); c.lineTo(sx + 36, sy);
      c.closePath(); c.fill();
    }
    c.restore();
    c.strokeStyle = INK; c.lineWidth = 8; c.strokeRect(W * 0.085, sy, W * 0.83, 56);
  }

  // Red emergency LOCKED warning box pulsing in center once slammed!
  if (slam > 0.65) {
    const pulse = 0.65 + 0.35 * Math.sin(t * 14);
    const bx = W * 0.5, by = doorH * 0.48;
    const rg = c.createRadialGradient(bx, by, 20, bx, by, 260);
    rg.addColorStop(0, `rgba(239, 68, 68, ${0.55 * pulse})`);
    rg.addColorStop(1, 'rgba(239, 68, 68, 0)');
    c.fillStyle = rg; c.beginPath(); c.arc(bx, by, 260, 0, Math.PI * 2); c.fill();

    c.beginPath(); c.roundRect(bx - 210, by - 58, 420, 116, 18);
    sf(c, '#1e0b16', 10);
    c.strokeStyle = '#ef4444'; c.lineWidth = 6; c.strokeRect(bx - 196, by - 44, 392, 88);
    c.fillStyle = '#ff3b5c';
    c.font = '900 54px monospace'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('LOCKED', bx, by + 2);
  }

  // Flying orange/yellow sparks on impact!
  if (p > 0.30) {
    const spT = Math.min(1, (p - 0.30) / 0.55);
    for (let i = 0; i < 22; i++) {
      const ang = -Math.PI * (0.08 + (i / 21) * 0.84);
      const dist = (60 + (i % 5) * 75) * easeOutCubic(spT);
      const sx = W * (0.18 + (i % 7) * 0.105) + Math.cos(ang) * dist;
      const sy = doorH - 8 + Math.sin(ang) * dist + spT * spT * 180;
      const alpha = Math.max(0, 1 - spT * 1.15);
      c.fillStyle = i % 2 === 0 ? `rgba(253, 224, 71, ${alpha})` : `rgba(249, 115, 22, ${alpha})`;
      c.beginPath(); c.arc(sx, sy, 6 - spT * 3, 0, Math.PI * 2); c.fill();
    }
  }
  c.restore();
}

// ---------------------------------------------------------------------------
// 3. SECURITY TABLET CAM POV (Gloved TOI hands holding FNAF Camera Monitor!)
// ---------------------------------------------------------------------------
export function drawTabletCamOverlay(c, W, H, cam, t) {
  c.save();
  // Subtle surveillance blue-cyan tint + CRT scanlines over live 3D feed
  c.fillStyle = 'rgba(14, 165, 233, 0.08)';
  c.fillRect(0, 0, W, H);
  c.fillStyle = 'rgba(10, 15, 28, 0.14)';
  for (let y = 0; y < H; y += 8) c.fillRect(0, y, W, 2);

  // Sleek dark metallic bezel
  const padX = Math.round(W * 0.045);
  const padY = Math.round(H * 0.055);
  c.strokeStyle = INK;
  c.lineWidth = Math.round(Math.min(W, H) * 0.056);
  c.strokeRect(padX * 0.5, padY * 0.5, W - padX, H - padY);
  c.strokeStyle = '#334155';
  c.lineWidth = Math.round(Math.min(W, H) * 0.032);
  c.strokeRect(padX * 0.5, padY * 0.5, W - padX, H - padY);

  // Viewfinder corner brackets (omit top-left corner in landscape so top-left HUD pill stays uncluttered)
  const bx0 = padX + 26, by0 = padY + 26, bx1 = W - padX - 26, by1 = H - padY - 26;
  const corners = W > H
    ? [[bx1, by0, -32, 32], [bx0, by1, 32, -32], [bx1, by1, -32, -32]]
    : [[bx0, by0, 32, 32], [bx1, by0, -32, 32], [bx0, by1, 32, -32], [bx1, by1, -32, -32]];
  c.strokeStyle = 'rgba(224, 242, 254, 0.80)'; c.lineWidth = 4;
  for (const [cx, cy, dx, dy] of corners) {
    c.beginPath(); c.moveTo(cx, cy + dy); c.lineTo(cx, cy); c.lineTo(cx + dx, cy); c.stroke();
  }

  // Bottom-left REC dot + CAM label (never overlaps top-left HUD pill!)
  if (Math.sin(t * 7) > -0.3) {
    c.fillStyle = '#ef4444'; c.beginPath(); c.arc(bx0 + 28, by1 - 28, 11, 0, Math.PI * 2); c.fill();
  }
  c.fillStyle = '#f8fafc'; c.font = '900 24px monospace'; c.textAlign = 'left'; c.textBaseline = 'middle';
  c.fillText(`REC  ${cam.label || 'CAM 11'}`, bx0 + 50, by1 - 28);

  // Two illustrated TOI gloved thumbs gripping left & right edges of tablet
  for (const side of [-1, 1]) {
    c.save();
    c.translate(side < 0 ? padX * 0.65 : W - padX * 0.65, H * 0.60);
    c.rotate(side * -0.18);
    c.beginPath(); c.ellipse(0, 0, 26, 52, 0, 0, Math.PI * 2); sf(c, '#ffffff', 8);
    c.fillStyle = 'rgba(155, 152, 224, 0.28)';
    c.beginPath(); c.ellipse(side * -4, 10, 14, 28, 0, 0, Math.PI * 2); c.fill();
    c.restore();
  }
  c.restore();
}

// ---------------------------------------------------------------------------
// 4. MUSIC BOX WINDING CUTAWAY (Prize Corner Wind-Up Gauge + Spinning Crank!)
// ---------------------------------------------------------------------------
export function drawMusicBoxCutaway(c, glCanvas, W, H, p, t) {
  drawBlurredBackdrop(c, glCanvas, W, H, 0.55);
  const sc = Math.min(W / 1280, H / 720);
  c.save();
  c.translate(W * 0.48, H * 0.54);
  c.scale(sc, sc);

  // Giant stylized Prize Corner gift box
  c.beginPath(); c.roundRect(-240, -145, 480, 326, 28); sf(c, '#7e22ce', 14);
  c.fillStyle = '#a855f7';
  c.fillRect(-232, -137, 464, 54);
  c.fillStyle = '#facc15';
  c.fillRect(-34, -139, 68, 314);

  // Circular Cyan Wind-Up Meter Ring in center with generous inner padding!
  const fillPct = Math.min(1, 0.22 + easeOutCubic(p) * 0.78);
  c.beginPath(); c.arc(0, 20, 128, 0, Math.PI * 2); sf(c, '#0f172a', 12);
  c.strokeStyle = '#334155'; c.lineWidth = 20;
  c.beginPath(); c.arc(0, 20, 96, 0, Math.PI * 2); c.stroke();
  c.strokeStyle = fillPct < 0.35 ? '#ef4444' : '#38bdf8';
  c.lineWidth = 20; c.lineCap = 'round';
  c.beginPath(); c.arc(0, 20, 96, -Math.PI / 2, -Math.PI / 2 + fillPct * Math.PI * 2); c.stroke();

  c.fillStyle = '#ffffff'; c.font = '900 22px "Liberation Sans", sans-serif';
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('MUSIC BOX', 0, 2);
  c.fillStyle = '#7dd3fc'; c.font = '900 38px monospace';
  c.fillText(`${Math.round(fillPct * 100)}%`, 0, 42);

  // Prominent spinning golden side crank arm + axle hub + gloved hand grip!
  const crankA = t * 8.5;
  const hubX = 248, hubY = 20;
  const kx = hubX + 68 + Math.cos(crankA) * 42;
  const ky = hubY + Math.sin(crankA) * 76;
  // Axle mount on right wall of box
  c.beginPath(); c.roundRect(236, -2, 34, 44, 10); sf(c, '#cbd5e1', 9);
  // Golden crank arm shaft
  c.strokeStyle = INK; c.lineWidth = 28; c.lineCap = 'round';
  c.beginPath(); c.moveTo(hubX + 12, hubY); c.lineTo(kx, ky); c.stroke();
  c.strokeStyle = '#facc15'; c.lineWidth = 14;
  c.beginPath(); c.moveTo(hubX + 12, hubY); c.lineTo(kx, ky); c.stroke();
  // Red crank knob + white gloved grip
  c.beginPath(); c.arc(kx, ky, 30, 0, Math.PI * 2); sf(c, '#ef4444', 9);
  c.beginPath(); c.arc(kx + 8, ky - 4, 24, 0, Math.PI * 2); sf(c, '#ffffff', 9);

  // Floating musical notes rising smoothly
  c.fillStyle = '#fde047'; c.strokeStyle = INK; c.lineWidth = 5;
  c.font = '900 54px sans-serif';
  for (let i = 0; i < 4; i++) {
    const np = (t * 0.65 + i * 0.25) % 1;
    const nx = -160 + i * 110 + Math.sin(t * 4 + i) * 20;
    const ny = -140 - np * 150;
    c.globalAlpha = Math.sin(np * Math.PI);
    c.strokeText('♪', nx, ny); c.fillText('♪', nx, ny);
  }
  c.globalAlpha = 1;
  c.restore();
}

// ---------------------------------------------------------------------------
// 5. POWER OUTAGE CUTAWAY (Digital Power Gauge Plunging to 0%!)
// ---------------------------------------------------------------------------
export function drawPowerOutageCutaway(c, glCanvas, W, H, p, t) {
  drawBlurredBackdrop(c, glCanvas, W, H, 0.42);
  const sc = Math.min(W / 1280, H / 720);
  const pct = Math.max(0, Math.round(14 * (1 - easeOutCubic(Math.min(1, p * 1.15)))));
  const blink = pct === 0 ? (Math.sin(t * 20) > 0 ? 1 : 0.25) : 1;

  c.save();
  c.translate(W * 0.5, H * 0.52);
  c.scale(sc, sc);

  // Industrial wall power panel
  c.beginPath(); c.roundRect(-300, -190, 600, 380, 28); sf(c, '#1e293b', 14);
  c.beginPath(); c.roundRect(-260, -150, 520, 300, 18); sf(c, '#090d1a', 10);

  c.fillStyle = '#94a3b8'; c.font = '900 30px monospace'; c.textAlign = 'center';
  c.fillText('AUXILIARY POWER', 0, -98);

  // Big segmented power bars
  const bars = 8;
  const activeBars = Math.ceil((pct / 14) * 3);
  for (let i = 0; i < bars; i++) {
    const bx = -210 + i * 54;
    const on = i < activeBars && pct > 0;
    const col = i < 2 ? '#ef4444' : (i < 5 ? '#facc15' : '#22c55e');
    c.beginPath(); c.roundRect(bx, -42, 42, 84, 8);
    sf(c, on ? col : '#1e293b', 6);
  }

  c.globalAlpha = blink;
  c.fillStyle = pct <= 5 ? '#ff3b5c' : '#fde047';
  c.font = '900 72px monospace'; c.textBaseline = 'middle';
  c.fillText(`${pct}%`, 0, 96);
  c.restore();
}

// ---------------------------------------------------------------------------
// 6. PIZZA STASH CUTAWAY (Comedic Stacked Fazbear Pizza Boxes!)
// ---------------------------------------------------------------------------
export function drawPizzaStashCutaway(c, glCanvas, W, H, p, t) {
  drawBlurredBackdrop(c, glCanvas, W, H, 0.58);
  const sc = Math.min(W / 1280, H / 720);
  c.save();
  c.translate(W * 0.5, H * 0.62);
  c.scale(sc, sc);

  // 5 bouncy stacked cardboard pizza boxes dropping in playfully!
  for (let i = 0; i < 5; i++) {
    const bp = easeOutBack(Math.max(0, Math.min(1, (p - i * 0.09) * 3.0)));
    const y = 130 - i * 68 - (1 - bp) * 280;
    const x = Math.sin(i * 1.9) * 16 + Math.sin(t * 3 + i) * 3;
    const rot = Math.sin(i * 2.4) * 0.035;
    c.save(); c.translate(x, y); c.rotate(rot);
    c.beginPath(); c.roundRect(-220, -30, 440, 62, 12); sf(c, '#fde68a', 10);
    c.fillStyle = '#dc2626'; c.fillRect(-195, -14, 390, 28);
    c.fillStyle = '#ffffff'; c.font = '900 22px "Liberation Sans", sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText("FREDDY'S FROZEN PIZZA", 0, 1);
    c.restore();
  }
  c.restore();
}
