/**
 * Data-Driven V4 Hybrid TOI Scene Director
 * Strictly obeys beat-level choreography from timeline.json:
 *   - Supports all 8 z-fight-free 3D sets (office, hallway_corridor, dining, parts_service, prize_corner, vent_shaft, sunrise_exit, bus_stop)
 *   - Strictly non-colliding spatial zones for animatronics (never walks through office desk/fan!)
 *   - Dynamically moves office swivel chair aside whenever the guard is standing!
 *   - Smooth eased camera presets (12 angles) + reaction camera shake + Dutch tilt on panic
 *   - Time-freeze FX (halts fan, lights, and animatronics with icy shockwave!), speed lines, and talking lip-sync
 */

import * as THREE from '/three/three.module.js';

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function lerp(a, b, t) { return a + (b - a) * t; }
function easeOutCubic(t) { const u = clamp(t, 0, 1); return 1 - Math.pow(1 - u, 3); }
function easeInOutSine(t) { const u = clamp(t, 0, 1); return -(Math.cos(Math.PI * u) - 1) / 2; }
function smoothstep(e0, e1, x) {
  const t = clamp((x - e0) / (e1 - e0 || 1e-6), 0, 1);
  return t * t * (3 - 2 * t);
}

// Parse either legacy string "foxy" or V4 structured {name, zone, action}
function normalizeAnimList(rawList, sc) {
  if (!Array.isArray(rawList)) return [];
  const defaultAction = sc.fx === 'time_freeze' ? 'frozen' : (sc.red_alert ? 'lunge' : 'stalk');
  return rawList.slice(0, 3).map((item, idx) => {
    if (typeof item === 'string') {
      return { name: item, zone: 'auto', action: defaultAction, idx };
    }
    return {
      name: item.name || 'foxy',
      zone: item.zone || 'auto',
      action: item.action || defaultAction,
      idx,
    };
  });
}

function isSpeakingAt(sc, t) {
  if (!sc.captions || !sc.captions.length) return true;
  for (const card of sc.captions) {
    if (t >= card.start - 0.05 && t <= card.end + 0.05) return true;
  }
  return false;
}

export function createDirector(ctx) {
  const { scene, camera, sun, hemi, sets, actors, counterBadge, flCone } = ctx;

  function showSet(name) {
    const valid = sets[name] ? name : 'office';
    for (const [k, s] of Object.entries(sets)) s.visible = (k === valid);
    return valid;
  }

  function hideAll() {
    for (const a of Object.values(actors)) {
      a.visible = false;
      a.scale.set(1, 1, 1);
    }
    flCone.visible = false;
  }

  function applyCamera(camPos, lookAt, fovBase, isVertical, roll = 0, shakeAmt = 0, t = 0) {
    const fov = isVertical ? Math.min(64, fovBase + 16) : fovBase;
    const sx = shakeAmt ? Math.sin(t * 54) * shakeAmt : 0;
    const sy = shakeAmt ? Math.cos(t * 67) * shakeAmt * 0.7 : 0;
    camera.position.set(camPos[0] + sx, camPos[1] + sy, camPos[2]);
    camera.up.set(Math.sin(roll), Math.cos(roll), 0);
    camera.lookAt(lookAt[0], lookAt[1], lookAt[2]);
    if (Math.abs(camera.fov - fov) > 0.05) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
  }

  function resolveAnimZone(setName, zone, name, idx, e, isFrozen) {
    if (name === 'mangle' || zone === 'ceiling') {
      return [0.35, 2.08, -0.25, 0];
    }
    if (setName === 'office') {
      if (zone === 'left_vent')  return [-3.08, 0.0, isFrozen ? -2.75 : lerp(-3.15, -2.55, e), 0.42];
      if (zone === 'right_vent') return [ 3.08, 0.0, isFrozen ? -2.75 : lerp(-3.15, -2.55, e), -0.42];
      if (zone === 'hall_far')   return [0.05, 0.0, isFrozen ? -6.2 : lerp(-7.8, -5.0, e), 0];
      if (zone === 'hall_door')  return [0.08, 0.0, isFrozen ? -3.05 : lerp(-3.8, -2.85, e), -0.08];
      if (zone === 'behind_desk_left')  return [-1.25, 0.0, -2.55, 0.16];
      if (zone === 'behind_desk_right') return [ 1.15, 0.0, -2.55, -0.18];
      if (zone === 'slumped_floor')     return [ 0.65, 0.0, 0.25, -0.22];
      if (zone === 'office_front_right') return [1.62, 0.0, isFrozen ? 0.35 : lerp(-0.35, 0.55, e), -0.34];
      // Smart collision-free auto slots (NEVER overlapping desk z = -2.00..-0.90!)
      const autoOffice = [
        [1.55, 0.0, isFrozen ? 0.25 : lerp(-0.30, 0.50, e), -0.32],  // clearly IN FRONT of desk!
        [0.05, 0.0, -2.85, -0.08],                                   // clearly at hallway doorway BEHIND desk!
        [-3.08, 0.0, -2.72, 0.40],                                   // clearly peeking from left vent!
      ];
      return autoOffice[idx % autoOffice.length];
    }
    if (setName === 'hallway_corridor') {
      const zOff = idx * -2.2;
      return [idx === 0 ? 0.35 : (idx === 1 ? -0.95 : 1.05), 0.0, isFrozen ? (-2.2 + zOff) : lerp(-5.5 + zOff, -1.6 + zOff, e), idx === 1 ? 0.18 : -0.18];
    }
    if (setName === 'vent_shaft') {
      return [0.0, 0.0, isFrozen ? -2.2 : lerp(-5.2, -1.6, e), 0];
    }
    if (setName === 'dining') {
      return [isFrozen ? 2.4 + idx * 1.4 : lerp(4.2, 2.0, e) + idx * 1.45, 0.0, -0.20, -0.15];
    }
    if (setName === 'prize_corner') {
      if (name === 'puppet') return [1.65, lerp(0.55, 0.96, e), -1.10, -0.20];
      return [-1.85 + idx * 1.5, 0.0, -1.55, 0.20];
    }
    if (setName === 'parts_service') {
      const ps = [
        [1.25, 0.0, -1.10, -0.28],
        [-1.85, 0.0, -1.60, 0.28],
        [0.20, 0.0, -2.25, 0.0],
      ];
      return ps[idx % ps.length];
    }
    return [1.65 + idx * 1.1, 0.0, -0.95, -0.28];
  }

  function stageScene(sc, p, t, isVertical = false) {
    hideAll();
    const fx = sc.fx || 'none';
    const isFrozen = fx === 'time_freeze';
    const cue = {
      rewind: null,
      sixAM: null,
      itsMe: !!sc.its_me || fx === 'its_me',
      timeFreeze: isFrozen ? { p } : null,
      speedLines: fx === 'speed_lines' || sc.hero_pose === 'sprint_profile',
      redAlert: !!sc.red_alert || fx === 'red_alert',
      tabletCam: null,
      watchInsert: null,
      hudCounter: null,
      timeBadge: sc.time_badge || null,
      indoorDust: true,
    };

    // Dedicated crisp VHS Rewind beat
    if (sc.rewind_beat || fx === 'rewind_beat') {
      cue.rewind = {
        from: sc.counter_start ?? 100,
        to: sc.counter_end ?? 99,
        icon: sc.counter_icon || 'heart',
        phase: p,
      };
      return cue;
    }

    // Dedicated crisp 6:00 AM victory flip beat
    if (sc.six_am_beat || fx === 'six_am_beat') {
      cue.sixAM = { flip: smoothstep(0.18, 0.45, p) };
      return cue;
    }

    const setName = showSet(sc.set || 'office');
    cue.indoorDust = setName !== 'sunrise_exit' && setName !== 'bus_stop';
    const guard = actors.guard;
    guard.visible = true;
    const e = easeInOutSine(p);
    const ePop = easeOutCubic(p);

    // 1. Lighting & live set prop animation (respects time_freeze!)
    if (setName === 'office') {
      const red = cue.redAlert;
      const bgHex = isFrozen ? 0x0f253d : (red ? 0x260910 : 0x1b1633);
      scene.background = new THREE.Color(bgHex);
      scene.fog = new THREE.FogExp2(bgHex, 0.028);
      sun.position.set(-4.5, 7.5, 5.5);
      sun.color.setHex(isFrozen ? 0xbae6fd : (red ? 0xff9a9a : 0xffe6ba));
      sun.intensity = isFrozen ? 2.6 : 2.5;
      hemi.color.setHex(isFrozen ? 0x7dd3fc : (red ? 0xfca5a5 : 0xbae6fd));
      hemi.groundColor.setHex(0x281e42); hemi.intensity = 1.5;

      const u = sets.office.userData;
      if (!isFrozen) u.fanBlades.rotation.z = t * 18;
      u.stickyGrp.visible = !!sc.sticky_notes;
      u.redAlert.intensity = red ? (10 + 8 * Math.sin(t * 14)) : 0;
      u.updateClock(sc.night || 'NIGHT 1', sc.clock || '12:00 AM');
    } else if (setName === 'hallway_corridor') {
      const bgHex = isFrozen ? 0x0f253d : (cue.redAlert ? 0x280812 : 0x18132e);
      scene.background = new THREE.Color(bgHex);
      scene.fog = new THREE.FogExp2(bgHex, 0.042);
      sun.position.set(-3.0, 7.5, 5.0); sun.color.setHex(isFrozen ? 0xbae6fd : 0xffe6c2); sun.intensity = 2.4;
      hemi.color.setHex(0x93c5fd); hemi.groundColor.setHex(0x221a3c); hemi.intensity = 1.4;
      const flicker = fx === 'flashlight_flicker' ? (Math.sin(t * 32) > 0 ? 15 : 4) : 12;
      sets.hallway_corridor.userData.lamps.forEach((l, i) => { l.intensity = i === 1 ? flicker : 11; });
    } else if (setName === 'vent_shaft') {
      scene.background = new THREE.Color(0x0c111d);
      scene.fog = new THREE.FogExp2(0x0c111d, 0.065);
      sun.position.set(0, 3.0, 4.0); sun.color.setHex(0xe2e8f0); sun.intensity = 2.2;
      hemi.color.setHex(0x94a3b8); hemi.groundColor.setHex(0x1e293b); hemi.intensity = 1.35;
      if (!isFrozen) sets.vent_shaft.userData.ventFan.rotation.z = t * 7.5;
    } else if (setName === 'dining') {
      const bgHex = isFrozen ? 0x102840 : 0x211940;
      scene.background = new THREE.Color(bgHex);
      scene.fog = new THREE.FogExp2(bgHex, 0.022);
      sun.position.set(-5.0, 8.5, 6.5); sun.color.setHex(isFrozen ? 0xbae6fd : 0xffebc2); sun.intensity = 2.7;
      hemi.color.setHex(0xc4b5fd); hemi.groundColor.setHex(0x2a1d4a); hemi.intensity = 1.45;
    } else if (setName === 'parts_service') {
      scene.background = new THREE.Color(isFrozen ? 0x0f2438 : 0x161524);
      scene.fog = new THREE.FogExp2(isFrozen ? 0x0f2438 : 0x161524, 0.032);
      sun.position.set(-4.0, 7.5, 5.5); sun.color.setHex(isFrozen ? 0xbae6fd : 0xfecaca); sun.intensity = 2.35;
      hemi.color.setHex(0x93c5fd); hemi.groundColor.setHex(0x1e1d2b); hemi.intensity = 1.35;
    } else if (setName === 'prize_corner') {
      scene.background = new THREE.Color(isFrozen ? 0x112545 : 0x1b153d);
      scene.fog = new THREE.FogExp2(isFrozen ? 0x112545 : 0x1b153d, 0.026);
      sun.position.set(-4.5, 8.0, 6.0); sun.color.setHex(isFrozen ? 0xbae6fd : 0xfef08a); sun.intensity = 2.6;
      hemi.color.setHex(0xc4b5fd); hemi.groundColor.setHex(0x211847); hemi.intensity = 1.45;
      const pu = sets.prize_corner.userData;
      if (!isFrozen) pu.gear.rotation.z = t * 5.0;
      pu.lidPivot.rotation.x = -lerp(0.25, 1.25, smoothstep(0.10, 0.55, p));
      pu.notes.forEach((o, i) => {
        const nt = isFrozen ? 1.2 : t;
        const mp = (nt * 0.42 + i / pu.notes.length) % 1;
        o.position.set(lerp(-0.35, 1.65, mp) + Math.sin(nt * 3 + i) * 0.18, lerp(1.25, 3.15, mp), -0.95);
        o.rotation.y = nt * 3 + i;
      });
    } else if (setName === 'sunrise_exit') {
      scene.background = new THREE.Color(0xf97316);
      scene.fog = new THREE.FogExp2(0xfdba74, 0.014);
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

    // 2. Normalize Hero Pose & Animatronics — STRICTLY obeying the beat's instructions!
    const rawPose = sc.hero_pose || 'stand_idle';
    const heroPose = rawPose === 'stand' ? 'stand_idle' : rawPose;
    const isSitting = heroPose === 'sit_chair' || heroPose === 'sit_mask' || heroPose === 'sit_mask_coffee';
    const maskOn = !!sc.hero_mask || heroPose === 'sit_mask';
    const heroHolding = sc.hero_holding || 'none';
    const heroMood = sc.hero_mood || 'cool';
    const speaking = isSpeakingAt(sc, t);
    const animItems = normalizeAnimList(sc.animatronics, sc);
    const camMode = sc.camera || 'wide_establish';

    const isMoving = heroPose === 'sprint_profile' || heroPose === 'walk_profile';
    // 3. Place Guard cleanly inside current set with ZERO chair/desk collision & ZERO sliding-on-ice!
    let gx = -1.05, gy = 0, gz = 0.55, gRot = 0.14;
    if (setName === 'office') {
      const chair = sets.office.userData.chair;
      if (isSitting) {
        gx = -1.05; gy = 0; gz = 0.25; gRot = 0.22;
        chair.position.set(-1.05, 0, -0.06); chair.rotation.y = 0.22;
      } else {
        // Roll office chair cleanly out of the way so it NEVER slices through the standing guard!
        chair.position.set(-2.55, 0, 0.35); chair.rotation.y = 0.65;
        gx = isMoving ? lerp(-1.45, 0.35, e) : (animItems.length ? -1.18 : -0.68);
        gy = 0; gz = 0.60; gRot = animItems.length ? 0.18 : 0.06;
      }
    } else if (setName === 'dining') {
      if (isMoving || camMode === 'side_sprint') {
        gx = lerp(-3.4, 2.8, e); gy = 0; gz = 0.72; gRot = 0;
      } else {
        gx = -1.25; gy = 0; gz = 0.75; gRot = 0.15;
      }
    } else if (setName === 'hallway_corridor') {
      gx = isMoving ? lerp(-1.10, 0.90, e) : -0.55;
      gy = 0; gz = isMoving ? lerp(1.55, 0.35, e) : 0.95; gRot = isMoving ? 0.0 : 0.12;
    } else if (setName === 'vent_shaft') {
      gx = -0.25; gy = 0; gz = isMoving ? lerp(0.95, 0.15, e) : 0.55; gRot = 0.08;
    } else if (setName === 'prize_corner') {
      gx = heroPose === 'kneel_repair' ? -1.28 : (isMoving ? lerp(-2.1, -1.0, e) : -1.45);
      gy = 0; gz = heroPose === 'kneel_repair' ? -0.30 : 0.35; gRot = 0.18;
    } else if (setName === 'bus_stop') {
      gx = isSitting ? -1.05 : -0.78;
      gy = 0.22;
      gz = isSitting ? -2.35 : -1.30;
      gRot = 0.12;
    } else if (setName === 'sunrise_exit') {
      gx = 0; gy = 0; gz = isMoving ? lerp(1.4, -1.4, e) : 0.35; gRot = 0;
    } else {
      gx = isMoving ? lerp(-1.8, 0.6, e) : -1.15; gy = 0; gz = 0.55; gRot = 0.16;
    }

    guard.position.set(gx, gy, gz);
    guard.rotation.y = gRot;
    const lookX = animItems.length ? 0.7 : 0;
    guard.userData.update({ pose: heroPose, mood: heroMood, maskOn, holding: heroHolding, speaking, lookX }, t);

    // Optional flashlight cone originating cleanly from flashlight lens
    if ((heroHolding === 'flashlight' || fx === 'flashlight_flicker') && (heroPose === 'sprint_profile' || heroPose === 'peek_corner')) {
      flCone.visible = true;
      const dx = heroPose === 'peek_corner' ? 0.56 : 0.65;
      const dy = heroPose === 'peek_corner' ? 1.08 : 1.30;
      flCone.position.set(gx + dx, dy, gz + 0.08);
    }

    // 4. Place Animatronics into strictly collision-free zones + ground shadow projection!
    let primaryAnimPos = null;
    for (const item of animItems) {
      const a = actors[item.name];
      if (!a) continue;
      a.visible = true;
      const aFrozen = isFrozen || item.action === 'frozen';
      const [ax, ay, az, ar] = resolveAnimZone(setName, item.zone, item.name, item.idx, e, aFrozen);
      const finalY = item.name === 'puppet' ? Math.max(0.35, ay) : ay;
      a.position.set(ax, finalY, az);
      a.rotation.y = ar;
      if (a.userData.groundShadow) {
        if (finalY > 1.8) {
          a.userData.groundShadow.visible = false;
        } else {
          a.userData.groundShadow.visible = true;
          a.userData.groundShadow.position.y = 0.018 - finalY;
          const scSh = Math.max(0.55, 1.0 - finalY * 0.45);
          a.userData.groundShadow.scale.set(scSh, scSh, 1);
        }
      }
      a.userData.update({
        action: aFrozen ? 'frozen' : item.action,
        angry: item.action === 'lunge' || cue.redAlert,
        lunging: item.action === 'lunge',
        frozen: aFrozen,
        frozenT: 0.75 + item.idx * 0.4,
      }, t);
      if (!primaryAnimPos) primaryAnimPos = [ax, finalY + 1.55, az];
    }

    // 5. True TOI-Histoire ~2.0-2.5s Multi-Shot Micro-Cuts + Smooth Eased Camera Choreography!
    const dur = Math.max(0.5, sc.duration || 4.0);
    const beatSeed = parseInt(String(sc.id || '0').replace(/\D/g, ''), 10) || 0;
    let activeCam = camMode;
    let subP = p;
    let subIdx = 0;

    const cutawayFx = fx === 'blast_doors_slam' || fx === 'music_box_wind' || fx === 'power_outage' || fx === 'pizza_stash' || fx === 'watch_insert';
    // Automatically split any beat >= 3.4s into 2-3 snappy TOI camera cuts (Shot -> Reaction/Insert -> Payoff!)
    const allowMicroCuts = setName !== 'sunrise_exit' && setName !== 'bus_stop' && setName !== 'vent_shaft' && !cutawayFx;
    if (allowMicroCuts && dur >= 5.6) {
      if (p < 0.36) { subIdx = 0; subP = p / 0.36; }
      else if (p < 0.68) { subIdx = 1; subP = (p - 0.36) / 0.32; }
      else { subIdx = 2; subP = (p - 0.68) / 0.32; }
    } else if (allowMicroCuts && dur >= 3.4) {
      if (p < 0.52) { subIdx = 0; subP = p / 0.52; }
      else { subIdx = 1; subP = (p - 0.52) / 0.48; }
    }

    if (subIdx === 1) {
      // Snappy TOI reaction / shot-reverse-shot cut!
      if (camMode === 'closeup_face') {
        activeCam = primaryAnimPos ? 'closeup_monster' : 'two_shot_standoff';
      } else if (camMode === 'closeup_monster') {
        activeCam = 'closeup_face';
      } else if (camMode === 'side_sprint') {
        activeCam = primaryAnimPos ? 'low_monster' : 'dutch_panic';
      } else if (camMode === 'vent_peek') {
        activeCam = 'closeup_face';
      } else {
        const monsterLunge = animItems.some((a) => a.action === 'lunge' || a.action === 'stalk');
        if (primaryAnimPos && (monsterLunge || beatSeed % 2 === 1)) {
          activeCam = 'closeup_monster';
        } else {
          activeCam = 'closeup_face';
        }
      }
    } else if (subIdx === 2) {
      // Punchy payoff / wide standoff cut!
      activeCam = (heroPose === 'panic_dodge' || cue.redAlert) ? 'dutch_panic' : (primaryAnimPos ? 'two_shot_standoff' : 'over_shoulder');
    }

    // Diegetic TOI Cutaways & Insert Shots!
    if (fx === 'blast_doors_slam' || fx === 'music_box_wind' || fx === 'power_outage' || fx === 'pizza_stash') {
      cue.cutaway = { type: fx, p };
    }
    if (fx === 'tablet_cam' || (heroHolding === 'tablet' && subIdx === 1 && primaryAnimPos)) {
      const camLabels = {
        office: 'CAM 01 - OFFICE HALL',
        hallway_corridor: 'CAM 07 - MAIN HALL',
        dining: 'CAM 04 - DINING AREA',
        parts_service: 'CAM 08 - PARTS & SERVICE',
        prize_corner: 'CAM 11 - PRIZE CORNER',
        vent_shaft: 'CAM 05 - AIR VENT',
      };
      cue.tabletCam = { label: camLabels[setName] || 'CAM 11 - LIVE FEED', p: subP };
      // Real CCTV feed POV: hide the guard so the monitor shows the room/hallway/animatronic, not the guard looking at himself!
      guard.visible = false;
      flCone.visible = false;
      activeCam = primaryAnimPos ? 'closeup_monster' : 'cctv_room_pan';
    }
    if (fx === 'watch_insert' || (isFrozen && heroHolding === 'watch' && subIdx === 1)) {
      const rem = Math.max(0, 5.0 - subP * 5.0);
      cue.watchInsert = {
        label: isFrozen ? `${rem.toFixed(1)}s` : (sc.clock || '12:04 AM'),
        sub: isFrozen ? 'TIME FROZEN' : (sc.night || 'NIGHT 1'),
        p: fx === 'watch_insert' ? p : subP,
        isFrozen,
      };
    }

    const subE = easeInOutSine(subP);
    const subPop = easeOutCubic(subP);
    const shake = (cue.redAlert || animItems.some((a) => a.action === 'lunge' && !isFrozen)) ? 0.012 : 0;

    if (activeCam === 'cctv_room_pan') {
      // High wall-mounted security camera sweeping slowly across the FNAF set
      const panX = lerp(-0.65, 0.75, subE);
      applyCamera([panX * 0.4 - 1.15, 2.85, 3.65], [panX, 1.35, -3.2], 50, isVertical, 0, 0, t);
    } else if (activeCam === 'side_sprint') {
      applyCamera([gx + 0.85, 1.72, isVertical ? 6.2 : 5.35], [gx + 0.75, 1.32, -0.6], 45, isVertical, 0, shake, t);
    } else if (activeCam === 'closeup_face') {
      applyCamera([lerp(gx - 0.45, gx + 0.35, subPop), 1.90, lerp(gz + 2.25, gz + 1.95, subPop)], [gx, 1.80, gz], 38, isVertical, 0, shake * 0.6, t);
    } else if (activeCam === 'closeup_monster' && primaryAnimPos) {
      applyCamera([lerp(primaryAnimPos[0] - 0.55, primaryAnimPos[0] + 0.38, subPop), primaryAnimPos[1] + 0.12, lerp(primaryAnimPos[2] + 2.85, primaryAnimPos[2] + 2.38, subPop)], primaryAnimPos, 40, isVertical, -0.04, shake, t);
    } else if (activeCam === 'vent_peek') {
      const side = animItems[0]?.zone === 'right_vent' ? 1 : -1;
      applyCamera([side * 1.45, 1.35, lerp(-0.2, -0.65, subPop)], [side * 3.05, 1.10, -2.85], 42, isVertical, side * 0.04, shake, t);
    } else if (activeCam === 'ceiling_look_up') {
      applyCamera([gx - 0.4, 1.30, gz + 2.6], [0.35, 2.35, -0.25], 46, isVertical, 0, shake, t);
    } else if (activeCam === 'dutch_panic') {
      applyCamera([lerp(-1.55, -0.85, subPop), 1.55, lerp(4.1, 3.35, subPop)], [0.25, 1.48, -0.35], 44, isVertical, 0.11, Math.max(0.03, shake), t);
    } else if (activeCam === 'kneel_focus') {
      applyCamera([lerp(gx - 0.7, gx + 0.8, subE), 1.72, lerp(gz + 3.6, gz + 3.1, subE)], [gx + 1.15, 1.35, gz - 0.75], 43, isVertical, 0, 0, t);
    } else if (activeCam === 'busstop_reveal' || setName === 'bus_stop') {
      applyCamera([lerp(-1.75, -0.45, subE), 1.74, lerp(4.3, 3.25, subE)], [0.45, 1.58, -2.55], 44, isVertical, 0, 0, t);
    } else if (activeCam === 'two_shot_standoff') {
      applyCamera([lerp(-0.45, 0.35, subE), 1.66, lerp(4.45, 3.85, subE)], [0.25, 1.45, 0.0], 43, isVertical, 0, shake, t);
    } else if (activeCam === 'over_shoulder') {
      applyCamera([lerp(gx - 1.35, gx - 0.85, subE), 1.72, lerp(gz + 2.85, gz + 2.35, subE)], [0.35, 1.42, -1.15], 43, isVertical, 0, shake * 0.7, t);
    } else if (activeCam === 'low_monster') {
      applyCamera([lerp(-1.75, -0.85, subE), 1.28, lerp(4.15, 3.55, subE)], [0.35, 1.60, -0.75], 46, isVertical, -0.05, shake, t);
    } else if (setName === 'vent_shaft') {
      applyCamera([0.0, 1.38, lerp(3.4, 2.5, subE)], [0.0, 1.25, -2.6], 50, isVertical, 0, shake, t);
    } else if (setName === 'sunrise_exit') {
      applyCamera([lerp(1.8, -1.2, subE), 1.65, lerp(4.5, 1.9, subE)], [0, 1.45, -4.5], 46, isVertical, 0, 0, t);
    } else {
      applyCamera([lerp(-1.95, -0.95, subE), 1.78, lerp(4.55, 4.05, subE)], [0.20, 1.44, -0.75], 44, isVertical, 0, shake * 0.5, t);
    }

    // 6. Story Counter Badge — 3D floating above guard on wide shots, crisp TOI top-left HUD pill on tight shots & 2D cutaways!
    const cStart = sc.counter_start ?? sc.counter_value ?? 100;
    const cEnd = sc.counter_end ?? cStart;
    const curVal = Math.abs(cEnd - cStart) > 2
      ? Math.round(lerp(cStart, cEnd, smoothstep(0.08, 0.92, p)))
      : (p > 0.65 ? cEnd : cStart);
    const danger = (sc.counter_icon === 'heart' || !sc.counter_icon) && curVal <= 5;
    const showCounter = sc.show_counter !== false;
    const tightShot = activeCam === 'closeup_face' || activeCam === 'closeup_monster' || activeCam === 'low_monster' || activeCam === 'vent_peek' || activeCam === 'dutch_panic' || !!cue.tabletCam || !!cue.cutaway || !!cue.watchInsert;
    if (showCounter && !tightShot) {
      counterBadge.visible = true;
      counterBadge.position.set(gx, gy + (heroPose === 'kneel_repair' ? 2.26 : 2.56), gz);
      counterBadge.userData.setValue(curVal, sc.counter_icon || 'heart', t, danger);
    } else {
      counterBadge.visible = false;
      if (showCounter) {
        cue.hudCounter = { val: curVal, icon: sc.counter_icon || 'heart', danger };
      }
    }

    return cue;
  }

  // Stage ONLY the dramatic 3D FNAF background for the TOI-Histoire comic thumbnail illustrator!
  function stageThumbnailBackdrop(variant) {
    hideAll();
    counterBadge.visible = false;
    showSet(variant === 2 ? 'hallway_corridor' : 'office');
    if (variant === 1) {
      scene.background = new THREE.Color(0x1b1638); scene.fog = new THREE.FogExp2(0x1b1638, 0.025);
      sun.position.set(-4.5, 7.5, 5.5); sun.color.setHex(0xffe6ba); sun.intensity = 2.8;
      hemi.color.setHex(0xbae6fd); hemi.groundColor.setHex(0x281e42); hemi.intensity = 1.6;
      sets.office.userData.stickyGrp.visible = true;
      sets.office.userData.redAlert.intensity = 0;
      applyCamera([0.0, 1.85, 4.4], [0.0, 1.65, -2.5], 46, false);
    } else if (variant === 2) {
      scene.background = new THREE.Color(0x102a46); scene.fog = new THREE.FogExp2(0x102a46, 0.032);
      sun.position.set(-3.0, 7.5, 5.0); sun.color.setHex(0xbae6fd); sun.intensity = 2.8;
      hemi.color.setHex(0x7dd3fc); hemi.groundColor.setHex(0x1e293b); hemi.intensity = 1.6;
      applyCamera([0.0, 1.80, 4.2], [0.0, 1.60, -6.0], 48, false);
    } else {
      scene.background = new THREE.Color(0x2e0912); scene.fog = new THREE.FogExp2(0x2e0912, 0.028);
      sun.position.set(-4.5, 7.5, 5.5); sun.color.setHex(0xfef08a); sun.intensity = 2.8;
      hemi.color.setHex(0xfca5a5); hemi.groundColor.setHex(0x2d0b14); hemi.intensity = 1.5;
      sets.office.userData.stickyGrp.visible = true;
      sets.office.userData.redAlert.intensity = 14;
      applyCamera([-0.3, 1.80, 4.2], [0.2, 1.62, -2.5], 46, false);
    }
  }

  return { stageScene, stageThumbnailBackdrop };
}
