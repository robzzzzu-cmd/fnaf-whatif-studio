/**
 * FNAF What If Studio — Authentic TOI-Histoire Style 1280x720 Comic Thumbnail Illustrator
 * Mimics the exact high-CTR visual formula of viral TOI Histoire thumbnails:
 *   1. Softly blurred 3D FNAF backdrop + vibrant colored radial backlight + subtle comic sunburst.
 *   2. HUGE crisp 2D cel-shaded foreground characters (60-75% of frame, head ~35% height!)
 *      with thick #180c36 ink contours and vivid rim lighting.
 *   3. Giant slanted yellow-to-gold comic hook text (2-3 words max, auto-fitted so NEVER clipped!).
 *   4. Crisp white comic speech bubble with directional tail pointing at the monster or guard!
 *   5. Optional glowing story-mechanic focal prop (stopwatch, glowing heart, battery, etc.).
 */

const INK = '#180c36';

function sf(c, fill, lw = 12) {
  if (fill) { c.fillStyle = fill; c.fill(); }
  c.strokeStyle = INK;
  c.lineWidth = lw;
  c.lineJoin = 'round';
  c.lineCap = 'round';
  c.stroke();
}

function drawSunburst(c, cx, cy, colorA, colorB) {
  c.save();
  // Vibrant radial glow behind focal characters
  const rg = c.createRadialGradient(cx, cy, 40, cx, cy, 760);
  rg.addColorStop(0.0, colorA);
  rg.addColorStop(0.55, colorB);
  rg.addColorStop(1.0, 'rgba(10, 6, 24, 0.72)');
  c.fillStyle = rg;
  c.fillRect(0, 0, 1280, 720);

  // Subtle high-energy TOI comic rays
  c.translate(cx, cy);
  const rays = 22;
  c.fillStyle = 'rgba(255, 255, 255, 0.085)';
  for (let i = 0; i < rays; i++) {
    const a0 = (i * Math.PI * 2) / rays;
    const a1 = a0 + Math.PI / rays * 0.42;
    c.beginPath();
    c.moveTo(0, 0);
    c.arc(0, 0, 1100, a0, a1);
    c.closePath();
    c.fill();
  }
  c.restore();
}

function drawThumbHand(c, x, y, sc = 1, rot = 0, grip = false) {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(sc, sc);
  if (grip) {
    c.beginPath(); c.roundRect(-24, -20, 48, 40, 15); sf(c, '#ffffff', 9);
    c.strokeStyle = INK; c.lineWidth = 6;
    c.beginPath(); c.moveTo(-6, -18); c.lineTo(-6, 18); c.moveTo(10, -18); c.lineTo(10, 18); c.stroke();
  } else {
    c.beginPath(); c.arc(0, 3, 21, 0, Math.PI * 2); sf(c, '#ffffff', 9);
    const fingers = [
      [-19, -4, 9, 14, -0.55],
      [-9, -20, 8.5, 15, -0.18],
      [5, -22, 8.5, 16, 0.08],
      [18, -14, 8, 14, 0.38],
    ];
    for (const [fx, fy, rx, ry, ang] of fingers) {
      c.save(); c.translate(fx, fy); c.rotate(ang);
      c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      sf(c, '#ffffff', 8.5);
      c.restore();
    }
    c.beginPath(); c.arc(0, 4, 19, 0, Math.PI * 2); c.fillStyle = '#ffffff'; c.fill();
    c.fillStyle = 'rgba(155, 152, 224, 0.28)';
    c.beginPath(); c.arc(4, 9, 13, 0, Math.PI * 2); c.fill();
  }
  c.restore();
}

function drawBigGuard(c, x, y, scale, mode = 'panic', rimColor = '#38bdf8', prop = 'none') {
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);

  // Colored comic rim halo behind character silhouette
  c.save();
  c.shadowColor = rimColor;
  c.shadowBlur = 34;

  // Shoulders & Night Guard uniform torso
  c.beginPath();
  c.roundRect(-125, 118, 250, 260, [80, 80, 26, 26]);
  sf(c, '#1d6ff2', 13);
  c.restore();

  // Cel shading on torso
  c.save();
  c.beginPath(); c.roundRect(-120, 123, 240, 250, [74, 74, 24, 24]); c.clip();
  c.fillStyle = 'rgba(15, 29, 98, 0.30)';
  c.beginPath(); c.rect(25, 118, 115, 270); c.fill();
  c.fillStyle = 'rgba(255, 255, 255, 0.16)';
  c.beginPath(); c.ellipse(-74, 175, 42, 74, 0.25, 0, Math.PI * 2); c.fill();
  c.restore();

  // White collar + black tie + shiny gold badge
  c.beginPath(); c.moveTo(-48, 120); c.lineTo(0, 182); c.lineTo(48, 120); c.closePath(); sf(c, '#f8fafc', 9);
  c.beginPath(); c.moveTo(-16, 160); c.lineTo(16, 160); c.lineTo(24, 270); c.lineTo(0, 298); c.lineTo(-24, 270); c.closePath(); sf(c, '#16112b', 9);
  c.beginPath(); c.arc(62, 206, 24, 0, Math.PI * 2); sf(c, '#facc15', 8);
  c.fillStyle = '#fef9c3'; c.beginPath(); c.arc(56, 198, 8, 0, Math.PI * 2); c.fill();

  // HUGE Expressive TOI White Head (132px radius!)
  c.save();
  c.rotate(mode === 'panic' ? -0.06 : (mode === 'smug' ? 0.05 : -0.03));
  c.beginPath(); c.arc(0, 0, 132, 0, Math.PI * 2); sf(c, '#ffffff', 14);
  c.save();
  c.beginPath(); c.arc(0, 0, 125, 0, Math.PI * 2); c.clip();
  c.fillStyle = 'rgba(148, 146, 224, 0.28)';
  c.beginPath(); c.arc(58, 30, 108, 0, Math.PI * 2); c.fill();
  c.restore();

  if (mode === 'panic') {
    // Huge shocked TOI eyes with pinprick pupils + red veins
    for (const ex of [-44, 48]) {
      c.beginPath(); c.ellipse(ex, -8, 34, 42, 0, 0, Math.PI * 2); sf(c, '#ffffff', 9.5);
      c.fillStyle = INK; c.beginPath(); c.arc(ex + 9, -8, 10.5, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#ffffff'; c.beginPath(); c.arc(ex + 13, -13, 3.5, 0, Math.PI * 2); c.fill();
    }
    // Extreme worried angled eyebrows
    c.strokeStyle = INK; c.lineWidth = 13; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-84, -68); c.lineTo(-16, -46); c.stroke();
    c.beginPath(); c.moveTo(18, -46); c.lineTo(86, -68); c.stroke();
    // Giant screaming O-mouth with clipped tongue & upper teeth!
    c.beginPath(); c.ellipse(4, 62, 34, 42, 0, 0, Math.PI * 2); sf(c, '#4c0d19', 10);
    c.save();
    c.beginPath(); c.ellipse(4, 62, 29, 37, 0, 0, Math.PI * 2); c.clip();
    c.fillStyle = '#fb7185'; c.beginPath(); c.ellipse(4, 86, 22, 14, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#ffffff'; c.fillRect(-26, 24, 60, 14);
    c.restore();
    // Crisp cartoon flying sweat drops!
    for (const [sx, sy, sc] of [[-116, -42, 1.0], [-136, 12, 0.72], [118, -28, 0.8]]) {
      c.save(); c.translate(sx, sy); c.scale(sc, sc);
      c.beginPath(); c.moveTo(0, -28); c.quadraticCurveTo(-22, 8, 0, 22); c.quadraticCurveTo(22, 8, 0, -28);
      sf(c, '#38bdf8', 7);
      c.fillStyle = '#e0f2fe'; c.beginPath(); c.arc(-5, 2, 5, 0, Math.PI * 2); c.fill();
      c.restore();
    }
  } else if (mode === 'smug') {
    // Classic TOI Histoire cocky half-lidded eyes + raised eyebrow + big confident grin!
    for (const ex of [-44, 48]) {
      c.fillStyle = INK;
      c.beginPath(); c.arc(ex + 6, -4, 24, 0, Math.PI); c.closePath(); c.fill();
      c.strokeStyle = INK; c.lineWidth = 10;
      c.beginPath(); c.moveTo(ex - 26, -4); c.lineTo(ex + 30, -4); c.stroke();
      c.fillStyle = '#ffffff'; c.beginPath(); c.arc(ex + 13, 3, 5.5, 0, Math.PI * 2); c.fill();
    }
    c.strokeStyle = INK; c.lineWidth = 13; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-82, -32); c.lineTo(-18, -26); c.stroke();
    c.beginPath(); c.moveTo(18, -36); c.quadraticCurveTo(54, -56, 88, -34); c.stroke();
    // Big confident comic smirk
    c.beginPath(); c.moveTo(-26, 48); c.quadraticCurveTo(20, 74, 58, 34);
    c.strokeStyle = INK; c.lineWidth = 12; c.stroke();
  } else {
    // Determined / intense stare
    for (const ex of [-44, 48]) {
      c.beginPath(); c.ellipse(ex, -6, 26, 30, 0, 0, Math.PI * 2); sf(c, '#ffffff', 9);
      c.fillStyle = INK; c.beginPath(); c.arc(ex + 8, -6, 13, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#ffffff'; c.beginPath(); c.arc(ex + 13, -12, 4.5, 0, Math.PI * 2); c.fill();
    }
    c.strokeStyle = INK; c.lineWidth = 13; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-84, -48); c.lineTo(-14, -26); c.stroke();
    c.beginPath(); c.moveTo(16, -26); c.lineTo(86, -48); c.stroke();
    c.beginPath(); c.moveTo(-28, 54); c.lineTo(36, 46); c.stroke();
  }

  // Night Guard Cap (chunky comic blue + gold button + rim highlight)
  c.beginPath(); c.arc(0, -40, 132, Math.PI * 1.04, Math.PI * 1.96); c.closePath(); sf(c, '#1e3a8a', 14);
  c.beginPath(); c.ellipse(28, -60, 114, 22, 0.04, 0, Math.PI * 2); sf(c, '#142459', 11);
  c.beginPath(); c.arc(0, -104, 19, 0, Math.PI * 2); sf(c, '#facc15', 8);
  c.restore();

  // Foreground expressive hands (classic TOI cheeks-grab on panic OR prop-hold on smug!)
  if (mode === 'panic') {
    drawThumbHand(c, -118, 86, 1.35, -0.45, false);
    drawThumbHand(c,  122, 86, 1.35,  0.45, false);
  } else if (prop === 'watch') {
    // Giant glowing Cyan Stopwatch held right in foreground!
    c.save(); c.translate(152, 128);
    const g = c.createRadialGradient(0, 0, 12, 0, 0, 108);
    g.addColorStop(0, 'rgba(56, 189, 248, 0.85)'); g.addColorStop(1, 'rgba(56, 189, 248, 0)');
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, 108, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.roundRect(-24, -84, 48, 28, 8); sf(c, '#facc15', 8);
    c.beginPath(); c.arc(0, 0, 66, 0, Math.PI * 2); sf(c, '#0ea5e9', 11);
    c.beginPath(); c.arc(0, 0, 50, 0, Math.PI * 2); sf(c, '#e0f2fe', 7);
    c.fillStyle = INK; c.font = '900 44px "Liberation Sans", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('05', 0, 4);
    c.restore();
    drawThumbHand(c, 108, 174, 1.25, -0.25, true);
  } else if (prop === 'coffee') {
    c.save(); c.translate(136, 148);
    c.beginPath(); c.roundRect(-42, -46, 84, 92, 14); sf(c, '#f8fafc', 10);
    c.strokeStyle = INK; c.lineWidth = 10; c.beginPath(); c.arc(42, 0, 22, -Math.PI * 0.45, Math.PI * 0.45); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 7;
    c.beginPath(); c.moveTo(-14, -56); c.quadraticCurveTo(-24, -86, -8, -112); c.stroke();
    c.beginPath(); c.moveTo(14, -56); c.quadraticCurveTo(24, -86, 8, -112); c.stroke();
    c.restore();
    drawThumbHand(c, 114, 168, 1.25, -0.2, true);
  } else {
    drawThumbHand(c, 132, 165, 1.25, -0.2, true);
  }

  c.restore();
}

function drawBigMonster(c, name, x, y, scale, rimColor = '#ef4444', frozen = false) {
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);

  c.save();
  c.shadowColor = frozen ? '#38bdf8' : rimColor;
  c.shadowBlur = 42;

  if (name === 'golden_freddy' || name === 'withered_freddy') {
    const isGold = name === 'golden_freddy';
    const main = isGold ? '#facc15' : '#92542b';
    const muz = isGold ? '#fef08a' : '#d69960';
    // Giant towering bear shoulders + torso
    c.beginPath(); c.roundRect(-155, 108, 310, 290, 88); sf(c, main, 14);
    c.restore();
    c.beginPath(); c.ellipse(0, 230, 96, 110, 0, 0, Math.PI * 2); sf(c, muz, 9);
    // Bowtie
    c.beginPath(); c.moveTo(0, 142); c.lineTo(-54, 112); c.lineTo(-54, 172); c.closePath(); sf(c, '#141122', 9);
    c.beginPath(); c.moveTo(0, 142); c.lineTo(54, 112); c.lineTo(54, 172); c.closePath(); sf(c, '#141122', 9);
    // Head leaning dramatically toward hero
    c.save(); c.rotate(isGold ? -0.14 : -0.06);
    for (const sx of [-114, 114]) {
      c.beginPath(); c.arc(sx, -108, 46, 0, Math.PI * 2); sf(c, main, 13);
      c.beginPath(); c.arc(sx, -108, 22, 0, Math.PI * 2); c.fillStyle = '#181422'; c.fill();
    }
    c.beginPath(); c.ellipse(0, 0, 138, 126, 0, 0, Math.PI * 2); sf(c, main, 14);
    c.beginPath(); c.ellipse(0, 44, 94, 56, 0, 0, Math.PI * 2); sf(c, muz, 11);
    c.beginPath(); c.ellipse(0, 10, 36, 22, 0, 0, Math.PI * 2); sf(c, '#141122', 9);
    c.beginPath(); c.roundRect(-58, -206, 116, 78, 12); sf(c, '#141122', 12);
    c.beginPath(); c.roundRect(-86, -138, 172, 24, 9); sf(c, '#141122', 11);
    for (const sx of [-48, 48]) {
      c.beginPath(); c.arc(sx, -34, 30, 0, Math.PI * 2); c.fillStyle = '#07050c'; c.fill();
      const eg = c.createRadialGradient(sx, -34, 3, sx, -34, 28);
      eg.addColorStop(0, '#ffffff'); eg.addColorStop(0.5, isGold ? 'rgba(254,240,138,0.8)' : 'rgba(255,60,60,0.8)'); eg.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = eg; c.beginPath(); c.arc(sx, -34, 28, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#ffffff'; c.beginPath(); c.arc(sx, -34, 9, 0, Math.PI * 2); c.fill();
    }
    c.restore();

  } else if (name === 'withered_bonnie') {
    c.beginPath(); c.roundRect(-145, 114, 290, 290, 76); sf(c, '#4338ca', 14);
    c.restore();
    c.beginPath(); c.ellipse(0, 235, 86, 102, 0, 0, Math.PI * 2); sf(c, '#6366f1', 9);
    c.beginPath(); c.moveTo(0, 145); c.lineTo(-54, 116); c.lineTo(-54, 174); c.closePath(); sf(c, '#dc2626', 9);
    c.beginPath(); c.moveTo(0, 145); c.lineTo(54, 116); c.lineTo(54, 174); c.closePath(); sf(c, '#dc2626', 9);
    c.save(); c.rotate(-0.08);
    c.beginPath(); c.roundRect(-102, -296, 58, 190, 28); sf(c, '#4338ca', 13);
    c.save(); c.translate(66, -124); c.rotate(0.42); c.beginPath(); c.roundRect(-28, -176, 58, 186, 28); sf(c, '#4338ca', 13); c.restore();
    c.beginPath(); c.roundRect(-132, -128, 264, 240, 56); sf(c, '#4338ca', 14);
    c.beginPath(); c.roundRect(-104, -100, 208, 158, 24); sf(c, '#090612', 11);
    c.fillStyle = '#475569'; c.fillRect(-84, -4, 168, 28);
    c.fillStyle = '#f8fafc'; for (let tx = -64; tx <= 64; tx += 32) c.fillRect(tx - 10, 24, 20, 28);
    for (const ex of [-48, 48]) {
      const g = c.createRadialGradient(ex, -46, 5, ex, -46, 56);
      g.addColorStop(0, '#ff3333'); g.addColorStop(0.5, 'rgba(255,30,45,0.68)'); g.addColorStop(1, 'rgba(255,0,0,0)');
      c.fillStyle = g; c.beginPath(); c.arc(ex, -46, 56, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#ffe4e6'; c.beginPath(); c.arc(ex, -46, 13, 0, Math.PI * 2); c.fill();
    }
    c.restore();

  } else if (name === 'puppet') {
    c.beginPath(); c.moveTo(-76, 98); c.quadraticCurveTo(-100, 240, -52, 380); c.lineTo(52, 380); c.quadraticCurveTo(100, 240, 76, 98); c.closePath();
    sf(c, '#120e1c', 14);
    c.restore();
    for (const by of [155, 225, 295]) { c.beginPath(); c.arc(0, by, 19, 0, Math.PI * 2); sf(c, '#f8fafc', 8); }
    // Long reaching striped arms!
    for (const side of [-1, 1]) {
      c.save(); c.translate(side * 66, 132); c.rotate(side * -0.78);
      c.beginPath(); c.roundRect(0, -22, side * 225, 44, 22); sf(c, '#120e1c', 11);
      c.fillStyle = '#f8fafc'; for (let s = 1; s <= 4; s++) c.fillRect(side * (s * 44) - 10, -16, 20, 32);
      c.restore();
    }
    c.save(); c.rotate(-0.08);
    c.beginPath(); c.ellipse(0, -24, 118, 146, 0, 0, Math.PI * 2); sf(c, '#ffffff', 14);
    c.fillStyle = '#7e22ce';
    for (const sx of [-48, 48]) {
      c.beginPath(); c.moveTo(sx - 14, 10); c.quadraticCurveTo(sx - 24, 62, sx - 6, 102); c.lineTo(sx + 16, 98); c.quadraticCurveTo(sx + 5, 58, sx + 14, 10); c.closePath(); c.fill();
    }
    for (const sx of [-48, 48]) {
      c.beginPath(); c.ellipse(sx, -24, 28, 36, 0, 0, Math.PI * 2); c.fillStyle = '#09060e'; c.fill();
      c.fillStyle = '#ffffff'; c.beginPath(); c.arc(sx, -24, 10, 0, Math.PI * 2); c.fill();
    }
    c.fillStyle = '#ef4444'; c.beginPath(); c.arc(-78, 28, 24, 0, Math.PI * 2); c.fill(); c.beginPath(); c.arc(78, 28, 24, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#dc2626'; c.lineWidth = 14; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-54, 58); c.quadraticCurveTo(0, 96, 54, 58); c.stroke();
    c.restore();

  } else if (name === 'toy_chica') {
    c.beginPath(); c.roundRect(-130, 116, 260, 270, 74); sf(c, '#facc15', 14);
    c.restore();
    c.beginPath(); c.arc(0, 134, 84, 0, Math.PI); c.closePath(); sf(c, '#ffffff', 10);
    c.fillStyle = '#ec4899'; c.font = '900 28px "Liberation Sans", sans-serif'; c.textAlign = 'center';
    c.fillText("LET'S", 0, 174); c.fillText('PARTY!', 0, 204);
    c.save(); c.rotate(-0.08);
    for (const rot of [-0.35, 0, 0.35]) {
      c.save(); c.translate(0, -118); c.rotate(rot);
      c.beginPath(); c.ellipse(0, -32, 20, 42, 0, 0, Math.PI * 2); sf(c, '#facc15', 10); c.restore();
    }
    c.beginPath(); c.arc(0, -8, 122, 0, Math.PI * 2); sf(c, '#facc15', 14);
    c.fillStyle = '#f472b6'; c.beginPath(); c.arc(-78, 20, 26, 0, Math.PI * 2); c.fill(); c.beginPath(); c.arc(78, 20, 26, 0, Math.PI * 2); c.fill();
    for (const ex of [-44, 44]) {
      c.beginPath(); c.arc(ex, -28, 32, 0, Math.PI * 2); c.fillStyle = '#09060e'; c.fill();
      c.fillStyle = '#ffffff'; c.beginPath(); c.arc(ex - 6, -28, 10, 0, Math.PI * 2); c.fill();
    }
    c.beginPath(); c.ellipse(0, 44, 44, 42, 0, 0, Math.PI * 2); sf(c, '#0c0812', 11);
    c.restore();

  } else {
    // WITHERED FOXY (iconic default crimson pirate fox lunging with steel hook & razor teeth!)
    c.beginPath(); c.roundRect(-138, 114, 276, 286, 76); sf(c, '#dc2626', 14);
    c.restore();
    c.beginPath(); c.roundRect(-78, 168, 156, 128, 22); sf(c, '#334155', 11);
    // Giant gleaming pirate hook swinging out toward the guard on a crimson forearm!
    c.save(); c.translate(-128, 195); c.rotate(-0.62);
    c.beginPath(); c.roundRect(-22, -118, 44, 126, 20); sf(c, '#b91c1c', 12);
    c.beginPath(); c.roundRect(-26, -128, 52, 24, 8); sf(c, '#475569', 10);
    c.beginPath(); c.arc(6, -162, 46, -Math.PI * 0.92, Math.PI * 0.45);
    c.strokeStyle = INK; c.lineWidth = 32; c.lineCap = 'round'; c.stroke();
    c.strokeStyle = '#f1f5f9'; c.lineWidth = 16; c.stroke();
    c.restore();
    c.save(); c.rotate(-0.10);
    for (const s of [-1, 1]) {
      c.beginPath(); c.moveTo(s * 54, -92); c.lineTo(s * 134, -228); c.lineTo(s * 116, -68); c.closePath(); sf(c, '#dc2626', 13);
    }
    c.beginPath(); c.ellipse(0, -10, 142, 118, 0, 0, Math.PI * 2); sf(c, '#dc2626', 14);
    // Wide snapping jaw with razor white teeth!
    c.beginPath(); c.roundRect(-86, 58, 172, 68, 22); sf(c, '#7f1d1d', 12);
    c.fillStyle = '#ffffff';
    for (let tx = -62; tx <= 62; tx += 31) {
      c.beginPath(); c.moveTo(tx - 11, 26); c.lineTo(tx, 58); c.lineTo(tx + 11, 26); c.fill();
      c.beginPath(); c.moveTo(tx - 11, 78); c.lineTo(tx, 46); c.lineTo(tx + 11, 78); c.fill();
    }
    c.beginPath(); c.ellipse(0, 10, 88, 44, 0, 0, Math.PI * 2); sf(c, '#ef4444', 11);
    c.beginPath(); c.ellipse(0, -10, 28, 18, 0, 0, Math.PI * 2); sf(c, '#111', 9);
    // Glowing golden eyes + raised eyepatch
    for (const ex of [-48, 48]) {
      c.beginPath(); c.arc(ex, -46, 30, 0, Math.PI * 2); sf(c, '#0a0712', 9);
      c.fillStyle = '#fde047'; c.beginPath(); c.arc(ex, -46, 13, 0, Math.PI * 2); c.fill();
    }
    c.beginPath(); c.ellipse(54, -84, 36, 26, -0.35, 0, Math.PI * 2); sf(c, '#141020', 10);
    c.restore();
  }

  // Optional frost sheen if frozen in time!
  if (frozen) {
    c.strokeStyle = '#7dd3fc'; c.lineWidth = 6;
    for (const [fx, fy, r] of [[-120, -110, 24], [115, -40, 20], [-80, 140, 22], [130, 110, 18]]) {
      c.beginPath();
      c.moveTo(fx - r, fy); c.lineTo(fx + r, fy);
      c.moveTo(fx, fy - r); c.lineTo(fx, fy + r);
      c.moveTo(fx - r * 0.7, fy - r * 0.7); c.lineTo(fx + r * 0.7, fy + r * 0.7);
      c.moveTo(fx - r * 0.7, fy + r * 0.7); c.lineTo(fx + r * 0.7, fy - r * 0.7);
      c.stroke();
    }
  }
  c.restore();
}

function drawToiHookText(c, text, x, y, maxW, baseSize = 118, tilt = -0.05, palette = 'yellow') {
  const clean = String(text || 'WAIT WHAT?!').trim().toUpperCase();
  c.save();
  c.translate(x, y);
  c.rotate(tilt);

  let size = baseSize;
  c.font = `900 ${size}px "Liberation Sans", "DejaVu Sans", sans-serif`;
  while (size > 46 && c.measureText(clean).width > maxW) {
    size -= 4;
    c.font = `900 ${size}px "Liberation Sans", "DejaVu Sans", sans-serif`;
  }

  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  c.lineCap = 'round';

  // Hard offset 3D comic drop shadow
  c.fillStyle = '#0d061f';
  c.strokeStyle = '#0d061f';
  c.lineWidth = Math.round(size * 0.24);
  c.strokeText(clean, 8, 11);
  c.fillText(clean, 8, 11);

  // Thick deep-indigo TOI outline
  c.strokeStyle = INK;
  c.lineWidth = Math.round(size * 0.22);
  c.strokeText(clean, 0, 0);

  // Vibrant comic vertical gradient fill
  const grad = c.createLinearGradient(0, -size * 0.52, 0, size * 0.52);
  if (palette === 'red') {
    grad.addColorStop(0, '#ff8080'); grad.addColorStop(0.5, '#ff2e43'); grad.addColorStop(1, '#b91c1c');
  } else if (palette === 'cyan') {
    grad.addColorStop(0, '#e0f2fe'); grad.addColorStop(0.45, '#38bdf8'); grad.addColorStop(1, '#0284c7');
  } else if (palette === 'green') {
    grad.addColorStop(0, '#dcfce7'); grad.addColorStop(0.5, '#4ade80'); grad.addColorStop(1, '#15803d');
  } else {
    grad.addColorStop(0, '#fff799'); grad.addColorStop(0.5, '#ffe01b'); grad.addColorStop(1, '#f59e0b');
  }
  c.fillStyle = grad;
  c.fillText(clean, 0, 0);
  c.restore();
}

function drawSpeechBubble(c, text, cx, cy, tailX, tailY) {
  const clean = String(text || '').trim();
  if (!clean) return;
  c.save();
  let size = 46;
  c.font = `900 ${size}px "Liberation Sans", "DejaVu Sans", sans-serif`;
  // Wrap into max 2 crisp lines
  const words = clean.split(/\s+/);
  let lines = [clean];
  if (words.length >= 2 && c.measureText(clean).width > 240) {
    const mid = Math.ceil(words.length / 2);
    lines = [words.slice(0, mid).join(' '), words.slice(mid).join(' ')];
  }
  const maxLineW = Math.max(...lines.map((l) => c.measureText(l).width));
  while (size > 28 && maxLineW > 280) {
    size -= 3;
    c.font = `900 ${size}px "Liberation Sans", "DejaVu Sans", sans-serif`;
    break;
  }
  const bw = Math.max(195, Math.min(340, Math.max(...lines.map((l) => c.measureText(l).width)) + 56));
  const bh = lines.length === 1 ? 94 : 138;

  // Hard comic shadow
  c.fillStyle = 'rgba(13, 6, 31, 0.72)';
  c.beginPath(); c.ellipse(cx + 8, cy + 10, bw / 2, bh / 2, 0, 0, Math.PI * 2); c.fill();

  // Bubble pointer tail
  c.beginPath();
  c.moveTo(cx - 24, cy + bh * 0.25);
  c.lineTo(tailX, tailY);
  c.lineTo(cx + 18, cy + bh * 0.35);
  c.closePath();
  sf(c, '#ffffff', 10);

  // Main white oval comic bubble
  c.beginPath(); c.ellipse(cx, cy, bw / 2, bh / 2, 0, 0, Math.PI * 2); sf(c, '#ffffff', 10);
  // Cover inner tail seam cleanly
  c.beginPath(); c.ellipse(cx, cy, bw / 2 - 5, bh / 2 - 5, 0, 0, Math.PI * 2); c.fillStyle = '#ffffff'; c.fill();

  // Crisp dark comic text
  c.fillStyle = INK;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const lh = size * 1.12;
  lines.forEach((ln, i) => {
    const ly = cy - ((lines.length - 1) * lh) / 2 + i * lh;
    c.fillText(ln, cx, ly);
  });
  c.restore();
}

function pickPrimaryMonster(tl, fallback = 'foxy') {
  const counts = {};
  for (const sc of (tl?.scenes || [])) {
    for (const a of (sc.animatronics || [])) {
      const n = typeof a === 'string' ? a : a.name;
      if (n && n !== 'mangle' && n !== 'balloon_boy') counts[n] = (counts[n] || 0) + 1;
    }
  }
  const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  return sorted.length ? sorted[0][0] : fallback;
}

export function renderToiThumbnail(ovCtx, glCanvas, variant, tl) {
  const W = 1280, H = 720;
  ovCtx.clearRect(0, 0, W, H);

  // 1. Softly blurred high-contrast 3D FNAF background
  ovCtx.save();
  ovCtx.filter = 'blur(5px) saturate(1.25) brightness(0.82)';
  ovCtx.drawImage(glCanvas, -16, -16, W + 32, H + 32);
  ovCtx.restore();

  const specs = (tl && tl.thumbnails) || [];
  const sp = specs[variant - 1] || {};
  const titleUpper = String(tl?.title || '').toUpperCase();
  const isFreeze = titleUpper.includes('FREEZE') || titleUpper.includes('TIME');
  const mainMonster = sp.monster || pickPrimaryMonster(tl, isFreeze ? 'golden_freddy' : 'foxy');

  // Auto-shorten hook text to punchy 2-3 word TOI punchline!
  const rawTop = sp.top_text || (variant === 1 ? (isFreeze ? 'HE MOVED?!' : 'NOT AGAIN!') : (variant === 2 ? (isFreeze ? 'FREEZE!' : 'TOO SLOW!') : '1 LIFE LEFT!'));
  const rawBubble = sp.speech_bubble || sp.bottom_text || (variant === 1 ? "IT'S ME..." : (variant === 2 ? 'WAIT WHAT?!' : 'NOPE.'));

  if (variant === 1) {
    // VARIANT 1: Classic TOI Shock/Twist Showdown (Huge Panic Guard Left + Towering Glowing Monster Right + Giant Yellow Text + White Comic Speech Bubble!)
    drawSunburst(ovCtx, 660, 340, 'rgba(56, 189, 248, 0.32)', 'rgba(124, 58, 237, 0.25)');
    drawBigMonster(ovCtx, mainMonster, 870, 375, 1.38, '#ef4444', false);
    drawBigGuard(ovCtx, 315, 425, 1.24, 'panic', '#38bdf8', 'none');
    drawToiHookText(ovCtx, rawTop, 420, 108, 720, 118, -0.045, 'yellow');
    drawSpeechBubble(ovCtx, rawBubble, 1055, 152, 955, 255);

  } else if (variant === 2) {
    // VARIANT 2: TOI Smug "I Broke The Game!" Comedy Gag (Cocky Smug Guard holding glowing prop + Frozen/Looming Monster + Bright Yellow/Cyan Hook!)
    drawSunburst(ovCtx, 640, 360, isFreeze ? 'rgba(56, 189, 248, 0.44)' : 'rgba(250, 204, 21, 0.36)', 'rgba(37, 99, 235, 0.26)');
    drawBigMonster(ovCtx, sp.monster || 'foxy', 885, 395, 1.32, '#38bdf8', isFreeze);
    drawBigGuard(ovCtx, 315, 430, 1.24, 'smug', '#facc15', isFreeze ? 'watch' : 'coffee');
    drawToiHookText(ovCtx, rawTop, 425, 108, 720, 120, -0.04, isFreeze ? 'cyan' : 'yellow');
    drawSpeechBubble(ovCtx, rawBubble, 1080, 148, 975, 255);

  } else {
    // VARIANT 3: TOI Intense Climax Boss Close-Up (Red/Gold Rim Light + Golden Freddy / Withered Bonnie towering right behind Guard!)
    drawSunburst(ovCtx, 680, 330, 'rgba(239, 68, 68, 0.44)', 'rgba(180, 83, 9, 0.30)');
    drawBigMonster(ovCtx, sp.monster || 'golden_freddy', 855, 360, 1.44, '#facc15', false);
    drawBigGuard(ovCtx, 345, 435, 1.26, 'determined', '#ef4444', 'none');
    drawToiHookText(ovCtx, rawTop, 455, 108, 760, 116, -0.05, 'red');
    drawSpeechBubble(ovCtx, rawBubble, 1045, 148, 935, 250);
  }

  // Clean subtle cinematic border vignette so it pops against YouTube light & dark mode!
  ovCtx.save();
  const vig = ovCtx.createRadialGradient(W / 2, H / 2, 420, W / 2, H / 2, 820);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(10, 5, 24, 0.42)');
  ovCtx.fillStyle = vig;
  ovCtx.fillRect(0, 0, W, H);
  ovCtx.restore();
}
