/**
 * Data-Driven V3 Hybrid TOI Scene Director
 * Reads ANY Gemini-generated episode timeline JSON and stages:
 *   - All 6 densely dressed 3D sets
 *   - All 10 illustrated 2.5D shadow-casting FNAF characters
 *   - Dynamic camera paths automatically adapted for 16:9 landscape OR native 9:16 vertical Shorts!
 *   - 3 high-CTR 16:9 YouTube thumbnails
 */

import * as THREE from '/three/three.module.js';

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function lerp(a, b, t) { return a + (b - a) * t; }
function smoothstep(e0, e1, x) {
  const t = clamp((x - e0) / (e1 - e0 || 1e-6), 0, 1);
  return t * t * (3 - 2 * t);
}

export function createDirector(ctx) {
  const { scene, camera, sun, hemi, sets, actors, counterBadge, flCone } = ctx;

  function showSet(name) {
    const valid = sets[name] ? name : 'office';
    for (const [k, s] of Object.entries(sets)) s.visible = (k === valid);
    return valid;
  }

  function hideAll() {
    for (const a of Object.values(actors)) a.visible = false;
    flCone.visible = false;
  }

  function applyCamera(camPos, lookAt, fovBase, isVertical) {
    // Automatically widen vertical FOV slightly so full-body characters + sets frame crisply on 9:16 phones!
    const fov = isVertical ? Math.min(64, fovBase + 16) : fovBase;
    camera.position.set(camPos[0], camPos[1], camPos[2]);
    camera.lookAt(lookAt[0], lookAt[1], lookAt[2]);
    if (Math.abs(camera.fov - fov) > 0.05) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
  }

  function stageScene(sc, p, t, isVertical = false) {
    hideAll();
    const cue = { rewind: null, sixAM: null, itsMe: false };

    // Handle VHS Rewind death beat cleanly
    if (sc.rewind_beat && p >= 0.56 && p <= 0.78) {
      cue.rewind = {
        from: sc.counter_start ?? 100,
        to: sc.counter_end ?? 99,
        icon: sc.counter_icon || 'heart',
        phase: (p - 0.56) / 0.22,
      };
      return cue;
    }

    // Handle 6:00 AM victory flip beat
    if (sc.six_am_beat && p < 0.36) {
      cue.sixAM = { flip: smoothstep(0.10, 0.24, p) };
      return cue;
    }

    const setName = showSet(sc.set || 'office');
    const guard = actors.guard;
    guard.visible = true;

    // Set lighting & atmosphere per environment
    if (setName === 'office') {
      const red = !!sc.red_alert;
      scene.background = new THREE.Color(red ? 0x260910 : 0x1b1633);
      scene.fog = new THREE.FogExp2(red ? 0x260910 : 0x1b1633, 0.032);
      sun.position.set(-4.5, 7.5, 5.5); sun.color.setHex(red ? 0xff9a9a : 0xffe6ba); sun.intensity = 2.4;
      hemi.color.setHex(red ? 0xfca5a5 : 0xbae6fd); hemi.groundColor.setHex(0x281e42); hemi.intensity = 1.45;
      const u = sets.office.userData;
      u.fanBlades.rotation.z = t * 18;
      u.stickyGrp.visible = !!sc.sticky_notes;
      u.redAlert.intensity = red ? (10 + 8 * Math.sin(t * 14)) : 0;
      u.updateClock(sc.night || 'NIGHT 1', sc.clock || '12:00 AM');
    } else if (setName === 'dining') {
      scene.background = new THREE.Color(0x211940);
      scene.fog = new THREE.FogExp2(0x211940, 0.022);
      sun.position.set(-5.0, 8.5, 6.5); sun.color.setHex(0xffebc2); sun.intensity = 2.7;
      hemi.color.setHex(0xc4b5fd); hemi.groundColor.setHex(0x2a1d4a); hemi.intensity = 1.45;
    } else if (setName === 'parts_service') {
      scene.background = new THREE.Color(0x161524);
      scene.fog = new THREE.FogExp2(0x161524, 0.034);
      sun.position.set(-4.0, 7.5, 5.5); sun.color.setHex(0xfecaca); sun.intensity = 2.3;
      hemi.color.setHex(0x93c5fd); hemi.groundColor.setHex(0x1e1d2b); hemi.intensity = 1.35;
    } else if (setName === 'prize_corner') {
      scene.background = new THREE.Color(0x1b153d);
      scene.fog = new THREE.FogExp2(0x1b153d, 0.028);
      sun.position.set(-4.5, 8.0, 6.0); sun.color.setHex(0xfef08a); sun.intensity = 2.6;
      hemi.color.setHex(0xc4b5fd); hemi.groundColor.setHex(0x211847); hemi.intensity = 1.45;
      const pu = sets.prize_corner.userData;
      pu.gear.rotation.z = t * 5.0;
      pu.lidPivot.rotation.x = -lerp(0.2, 1.25, smoothstep(0.15, 0.55, p));
      pu.notes.forEach((o, i) => {
        const mp = (t * 0.42 + i / pu.notes.length) % 1;
        o.position.set(lerp(-0.35, 1.65, mp) + Math.sin(t * 3 + i) * 0.18, lerp(1.25, 3.15, mp), -0.95);
        o.rotation.y = t * 3 + i;
      });
    } else if (setName === 'sunrise_exit') {
      scene.background = new THREE.Color(0xf97316);
      scene.fog = new THREE.FogExp2(0xfdba74, 0.015);
      sun.position.set(0, 7.5, -10); sun.color.setHex(0xfffbeb); sun.intensity = 3.2;
      hemi.color.setHex(0xfef08a); hemi.groundColor.setHex(0x9a3412); hemi.intensity = 1.6;
      sets.sunrise_exit.userData.confetti.forEach((cm, i) => {
        const u = cm.userData;
        cm.position.set(u.x + Math.sin(t * 2 + i) * 0.25, ((u.y0 - t * u.sp) % 5.0 + 5.0) % 5.0, u.z);
        cm.rotation.set(t * 3 + i, t * 2.5, i);
      });
    } else {
      scene.background = new THREE.Color(0xfb923c);
      scene.fog = new THREE.FogExp2(0xfdba74, 0.012);
      sun.position.set(-10.0, 8.5, 7.5); sun.color.setHex(0xfff1d6); sun.intensity = 3.2;
      hemi.color.setHex(0x93c5fd); hemi.groundColor.setHex(0x7c2d12); hemi.intensity = 1.55;
    }

    if (sc.its_me && Math.sin(t * 26) > 0.35) cue.itsMe = true;

    // Counter value interpolation / flip
    const cStart = sc.counter_start ?? 100;
    const cEnd = sc.counter_end ?? cStart;
    const curVal = Math.abs(cEnd - cStart) > 2
      ? Math.round(lerp(cStart, cEnd, smoothstep(0.08, 0.92, p)))
      : (p > 0.68 ? cEnd : cStart);
    const danger = (sc.counter_icon === 'heart' || !sc.counter_icon) && curVal <= 5;

    // Stage Guard + Animatronics + Camera based on scene preset!
    const camMode = sc.camera || 'wide_establish';
    const animList = Array.isArray(sc.animatronics) ? sc.animatronics : [];
    const heroPose = sc.hero_pose || (setName === 'dining' ? 'sprint_profile' : (setName === 'prize_corner' ? 'kneel_repair' : 'stand'));

    let gx = -0.9, gy = 0, gz = 0.45, gRot = 0;

    if (setName === 'dining' || camMode === 'side_sprint') {
      gx = lerp(-3.6, 3.2, p); gy = 0; gz = 0.65; gRot = 0;
      guard.position.set(gx, gy, gz); guard.rotation.y = gRot;
      guard.userData.update({ pose: 'sprint_profile', mood: sc.hero_mood || 'determined', holding: 'flashlight' }, t);
      flCone.visible = true; flCone.position.set(gx + 0.62, 1.28, gz + 0.08);
      applyCamera([gx + 0.85, 1.72, isVertical ? 6.2 : 5.45], [gx + 0.75, 1.32, -0.6], 45, isVertical);
    } else if (setName === 'prize_corner' || camMode === 'kneel_focus') {
      gx = -1.32; gy = 0; gz = -0.35; gRot = 0.18;
      guard.position.set(gx, gy, gz); guard.rotation.y = gRot;
      guard.userData.update({ pose: 'kneel_repair', mood: sc.hero_mood || 'determined', holding: 'screwdriver' }, t);
      applyCamera([lerp(-2.0, -0.5, p), 1.85, lerp(4.2, 3.7, p)], [0.25, 1.48, -1.15], 44, isVertical);
    } else if (setName === 'bus_stop' || camMode === 'busstop_reveal') {
      gx = -0.78; gy = 0.22; gz = -1.35; gRot = 0.12;
      guard.position.set(gx, gy, gz); guard.rotation.y = gRot;
      guard.userData.update({ pose: 'stand', mood: sc.hero_mood || (p > 0.5 ? 'panic' : 'cool'), holding: 'coffee' }, t);
      applyCamera([lerp(-1.85, -0.45, p), 1.72, lerp(4.5, 3.35, p)], [0.45, 1.58, -2.55], 44, isVertical);
    } else if (setName === 'sunrise_exit') {
      gx = 0; gy = 0; gz = lerp(1.5, -2.2, p); gRot = 0;
      guard.position.set(gx, gy, gz); guard.rotation.y = gRot;
      guard.userData.update({ pose: 'stand', mood: 'happy', holding: 'none' }, t);
      applyCamera([lerp(1.8, -1.4, p), 1.65, lerp(4.6, 1.8, p)], [0, 1.45, -4.5], 46, isVertical);
    } else if (camMode === 'closeup_face') {
      gx = -0.2; gy = 0; gz = 0.7; gRot = 0.08;
      guard.position.set(gx, gy, gz); guard.rotation.y = gRot;
      guard.userData.update({ pose: 'stand', mood: sc.hero_mood || 'determined', maskOn: !!sc.hero_mask, holding: sc.hero_holding || 'flashlight' }, t);
      applyCamera([lerp(-0.9, 0.7, p), 1.92, 2.75], [-0.1, 1.72, 0.65], 40, isVertical);
    } else if (camMode === 'over_shoulder') {
      gx = -0.95; gy = 0; gz = 0.48; gRot = -0.22;
      guard.position.set(gx, gy, gz); guard.rotation.y = gRot;
      guard.userData.update({ pose: heroPose, mood: sc.hero_mood || 'cool', maskOn: !!sc.hero_mask, holding: sc.hero_holding || 'tablet' }, t);
      applyCamera([lerp(-2.55, -1.95, p), 1.64, lerp(3.7, 3.25, p)], [0.2, 1.40, -0.5], 44, isVertical);
    } else {
      // Wide / low-angle establishing dramatic 3/4 shot
      gx = animList.length ? -1.05 : lerp(-1.3, 0.2, p);
      gy = 0; gz = 0.50; gRot = -0.18;
      guard.position.set(gx, gy, gz); guard.rotation.y = gRot;
      guard.userData.update({ pose: heroPose, mood: sc.hero_mood || 'cool', maskOn: !!sc.hero_mask, holding: sc.hero_holding || 'flashlight' }, t);
      const camZ = camMode === 'low_monster' ? 3.8 : 4.25;
      const camY = camMode === 'low_monster' ? 1.38 : 1.75;
      applyCamera([lerp(-2.2, -1.1, p), camY, lerp(camZ + 0.4, camZ - 0.3, p)], [0.25, 1.42, -0.6], 45, isVertical);
    }

    // Place requested FNAF animatronics cleanly into the 3D set!
    const slots = [
      [1.25, 0, lerp(-1.6, -0.15, p), -0.28],
      [2.45, 0, -1.25, -0.36],
      [-2.35, 0, -1.55, 0.36],
    ];
    animList.slice(0, 3).forEach((name, idx) => {
      const a = actors[name];
      if (!a) return;
      a.visible = true;
      if (name === 'mangle') {
        a.position.set(0.3, 1.88 + Math.sin(t * 3.5) * 0.10, -0.25);
        a.rotation.y = 0;
        a.userData.update({}, t);
      } else if (name === 'puppet' && setName === 'prize_corner') {
        a.position.set(1.65, lerp(0.55, 0.92, p), -1.05);
        a.rotation.y = -0.18;
        a.userData.update({ angry: false }, t);
      } else if (setName === 'dining') {
        a.position.set(lerp(4.4, 2.5, p) + idx * 1.4, 0, -0.15);
        a.rotation.y = 0;
        a.userData.update({ lunging: !!sc.red_alert }, t);
      } else {
        const [ax, ay, az, ar] = slots[idx];
        a.position.set(ax, name === 'puppet' ? 0.35 : ay, az);
        a.rotation.y = ar;
        a.userData.update({ angry: !!sc.red_alert || camMode === 'low_monster', lunging: !!sc.red_alert }, t);
      }
    });

    counterBadge.visible = sc.show_counter !== false;
    counterBadge.position.set(gx, gy + (heroPose === 'kneel_repair' ? 2.38 : 2.75), gz);
    counterBadge.userData.setValue(curVal, sc.counter_icon || 'heart', t, danger);

    return cue;
  }

  function stageThumbnail(variant, tl) {
    hideAll();
    const t = 1.6;
    const guard = actors.guard;
    counterBadge.visible = false;

    if (variant === 1) {
      showSet('office');
      scene.background = new THREE.Color(0x1b1633); scene.fog = new THREE.FogExp2(0x1b1633, 0.03);
      sun.position.set(-4.5, 7.5, 5.5); sun.color.setHex(0xffe6ba); sun.intensity = 2.6;
      hemi.color.setHex(0xbae6fd); hemi.groundColor.setHex(0x281e42); hemi.intensity = 1.5;
      sets.office.userData.stickyGrp.visible = true;
      guard.visible = true; guard.position.set(-1.35, 0, 0.95); guard.rotation.y = 0.22;
      guard.userData.update({ pose: 'stand', mood: 'panic', holding: 'flashlight' }, t);
      actors.foxy.visible = true; actors.foxy.position.set(0.85, 0, -0.45); actors.foxy.rotation.y = -0.22;
      actors.foxy.userData.update({ lunging: true }, t);
      actors.withered_bonnie.visible = true; actors.withered_bonnie.position.set(2.35, 0, -0.85); actors.withered_bonnie.rotation.y = -0.32;
      actors.withered_bonnie.userData.update({}, t);
      actors.puppet.visible = true; actors.puppet.position.set(-0.20, 0.45, -1.95);
      actors.puppet.userData.update({ angry: true }, t);
      applyCamera([-0.25, 1.80, 5.25], [0.35, 1.55, -0.5], 45, false);
    } else if (variant === 2) {
      showSet('office');
      scene.background = new THREE.Color(0x2a0810); scene.fog = new THREE.FogExp2(0x2a0810, 0.032);
      sun.position.set(-4.5, 7.5, 5.5); sun.color.setHex(0xfef08a); sun.intensity = 2.6;
      hemi.color.setHex(0xfca5a5); hemi.groundColor.setHex(0x2d0b14); hemi.intensity = 1.45;
      sets.office.userData.redAlert.intensity = 14;
      guard.visible = true; guard.position.set(-1.45, 0, 1.05); guard.rotation.y = 0.22;
      guard.userData.update({ pose: 'stand', mood: 'panic', holding: 'none' }, t);
      actors.golden_freddy.visible = true; actors.golden_freddy.position.set(1.45, 0, -0.15); actors.golden_freddy.rotation.y = -0.32;
      actors.golden_freddy.userData.update({}, t);
      actors.puppet.visible = true; actors.puppet.position.set(-0.05, 0.35, -1.25);
      actors.puppet.userData.update({ angry: false }, t);
      applyCamera([-0.15, 1.78, 5.10], [0.25, 1.52, -0.1], 45, false);
    } else {
      showSet('office');
      scene.background = new THREE.Color(0x1b1633); scene.fog = new THREE.FogExp2(0x1b1633, 0.028);
      sun.position.set(-4.5, 7.5, 5.5); sun.color.setHex(0xffe6ba); sun.intensity = 2.7;
      hemi.color.setHex(0xbae6fd); hemi.groundColor.setHex(0x281e42); hemi.intensity = 1.55;
      sets.office.userData.stickyGrp.visible = true;
      guard.visible = true; guard.position.set(-1.15, 0, 0.65); guard.rotation.y = -0.22;
      guard.userData.update({ pose: 'sit_mask_coffee' }, t);
      actors.withered_bonnie.visible = true; actors.withered_bonnie.position.set(1.25, 0, -0.20); actors.withered_bonnie.rotation.y = -0.32;
      actors.withered_bonnie.userData.update({}, t);
      actors.balloon_boy.visible = true; actors.balloon_boy.position.set(2.55, 0, 0.55); actors.balloon_boy.rotation.y = -0.32;
      actors.balloon_boy.userData.update({}, t);
      applyCamera([-0.25, 1.72, 4.95], [0.35, 1.48, -0.1], 45, false);
    }
  }

  return { stageScene, stageThumbnail };
}
