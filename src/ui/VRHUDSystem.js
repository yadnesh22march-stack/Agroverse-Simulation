/**
 * AgroVerse VR — Dual Hand-Mounted VR Heads-Up Display (Hand Panels)
 * 
 * Replaces intrusive eye-blocking head HUD with two ergonomic, high-DPI
 * smart holographic displays mounted directly to the player's controller grips (hands):
 * 
 * 1. LEFT HAND PANEL: "Operational Directives & Mission Tracker"
 *    - Mission Scene number, Title, Objective & Step
 *    - Animated progress bar & XP reward badge
 *    - Contextual Proximity Action Prompt (Cabin door, valves, switches)
 *    - Quick VR Controller Action shortcuts
 * 
 * 2. RIGHT HAND PANEL: "Precision Ag Farm Telemetry & Diagnostics"
 *    - Real-time RTK GPS 2.1cm status & Weather (Sunny · 02:30 PM)
 *    - Capital / Funds ($2,500 liquid cash)
 *    - Operator Rank & Experience Points (XP)
 *    - Vehicle Diagnostics: Speed (km/h), Engine RPM, Transmission gear, 3-point hitch status
 *    - Agronomy Dispatch Instructor Radio Toast (slides into right panel on dispatch)
 * 
 * ZERO visual obstruction: Headset view is 100% clear with natural farm immersion!
 */

import * as THREE from 'three';

export class VRHUDSystem {
  constructor(camera, audio, iwsdk = null) {
    this.camera = camera;
    this.audio = audio;
    this.iwsdk = iwsdk;

    this.root = new THREE.Group();
    this.root.name = 'VR_DualHand_HUD';

    // State cache
    this.state = {
      level: 'LEVEL 1 · PRECISION AG APPRENTICE',
      money: '$2,500',
      xp: '100 XP',
      time: '02:30 PM',
      timescale: '1.0x',
      missionNum: 'SCENE 01 / 15',
      missionTitle: 'Inspect Farm Equipment',
      missionObjective: 'Walk over to the John Deere 8530 Tractor in the yard.',
      missionStep: 'Follow golden waypoint beacon',
      missionXp: '+100 XP',
      missionProgress: 0.1,
      vehicleActive: false,
      vehicleName: 'JOHN DEERE 8530 // 330 HP',
      vehicleSpeed: '0.0',
      vehicleRpm: 850,
      vehicleGear: 'D',
      vehicleCoverage: '0%',
      vehicleHitch: 'DISCONNECTED',
      vehiclePov: '1ST PERSON (CABIN)',
      actionPrompt: '',
      actionPromptVisible: false,
      instructorToast: '',
      instructorToastTimer: 0
    };

    this._isVisible = true;

    // Create Left & Right hand panel 3D objects
    this.leftPanelObj = this.createHandPanel('left');
    this.rightPanelObj = this.createHandPanel('right');

    // Add fallback parents
    this.root.add(this.leftPanelObj.group);
    this.root.add(this.rightPanelObj.group);

    // Initial default positions (lowered down to sides if in desktop preview)
    this.leftPanelObj.group.position.set(-0.35, -0.28, -0.75);
    this.leftPanelObj.group.rotation.set(-0.30, 0.32, 0);

    this.rightPanelObj.group.position.set(0.35, -0.28, -0.75);
    this.rightPanelObj.group.rotation.set(-0.30, -0.32, 0);

    // Proxy visibility so setting this.root.visible toggles both hand panels
    let isRootVisible = true;
    Object.defineProperty(this.root, 'visible', {
      get: () => isRootVisible,
      set: (val) => {
        isRootVisible = Boolean(val);
        if (this.leftPanelObj && this.leftPanelObj.group) {
          this.leftPanelObj.group.visible = isRootVisible;
        }
        if (this.rightPanelObj && this.rightPanelObj.group) {
          this.rightPanelObj.group.visible = isRootVisible;
        }
      }
    });

    // Initial render
    this.renderLeftHandPanel();
    this.renderRightHandPanel();

    this.lastTelemetryUpdate = 0;
    this.isMountedToGrips = false;
  }

  createHandPanel(hand) {
    const group = new THREE.Group();
    group.name = `VR_HandPanel_${hand}`;

    // 1. Sleek metallic carbon chassis housing (20cm x 14cm x 1.2cm)
    const chassisGeo = new THREE.BoxGeometry(0.20, 0.14, 0.012);
    const chassisMat = new THREE.MeshStandardMaterial({
      color: 0x090d16,
      roughness: 0.3,
      metalness: 0.7
    });
    const chassis = new THREE.Mesh(chassisGeo, chassisMat);
    group.add(chassis);

    // 2. Glowing perimeter bezel rim (Emerald for Left, Cyan for Right)
    const borderColor = hand === 'left' ? 0x22c55e : 0x0ea5e9;
    const borderGeo = new THREE.BoxGeometry(0.204, 0.144, 0.003);
    const borderMat = new THREE.MeshBasicMaterial({ color: borderColor });
    const border = new THREE.Mesh(borderGeo, borderMat);
    border.position.z = -0.005;
    group.add(border);

    // 3. Ergonomic mounting bracket
    const mountGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.06, 12);
    const mountMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.6,
      roughness: 0.4
    });
    const mount = new THREE.Mesh(mountGeo, mountMat);
    mount.rotation.x = Math.PI / 2;
    mount.position.set(0, -0.075, -0.02);
    group.add(mount);

    // 4. Ultra High-DPI Canvas Screen (1024 x 700)
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 700;
    const ctx = canvas.getContext('2d');

    const texture = new THREE.CanvasTexture(canvas);
    texture.anisotropy = 8;

    const screenGeo = new THREE.PlaneGeometry(0.19, 0.13);
    const screenMat = new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true
    });
    const screen = new THREE.Mesh(screenGeo, screenMat);
    screen.position.z = 0.0065;
    group.add(screen);

    return {
      group,
      canvas,
      ctx,
      texture,
      screen
    };
  }

  updateMounting() {
    if (!this.iwsdk) return;
    const grips = this.iwsdk.controllerGrips || [];
    if (grips.length === 0) return;

    let leftGrip = null;
    let rightGrip = null;

    for (const grip of grips) {
      if (grip) {
        if (grip.userData.hand === 'left') leftGrip = grip;
        else if (grip.userData.hand === 'right') rightGrip = grip;
      }
    }
    if (!leftGrip && grips[1]) leftGrip = grips[1];
    if (!rightGrip && grips[0]) rightGrip = grips[0];

    // Mount Left Hand Panel onto Left Controller Grip
    if (leftGrip && this.leftPanelObj.group.parent !== leftGrip) {
      leftGrip.add(this.leftPanelObj.group);
      // Position above wrist, angled ergonomically towards eyes
      this.leftPanelObj.group.position.set(0.015, 0.065, 0.035);
      this.leftPanelObj.group.rotation.set(-Math.PI * 0.35, 0.14, -0.05);
      this.leftPanelObj.group.scale.set(1, 1, 1);
    }

    // Mount Right Hand Panel onto Right Controller Grip
    if (rightGrip && this.rightPanelObj.group.parent !== rightGrip) {
      rightGrip.add(this.rightPanelObj.group);
      // Position above wrist, angled ergonomically towards eyes
      this.rightPanelObj.group.position.set(-0.015, 0.065, 0.035);
      this.rightPanelObj.group.rotation.set(-Math.PI * 0.35, -0.14, 0.05);
      this.rightPanelObj.group.scale.set(1, 1, 1);
    }
  }

  renderLeftHandPanel() {
    const ctx = this.leftPanelObj?.ctx;
    if (!ctx) return;
    const s = this.state;

    ctx.clearRect(0, 0, 1024, 700);

    // Background gradient: sleek dark cyber-glass
    const bgGrad = ctx.createLinearGradient(0, 0, 0, 700);
    bgGrad.addColorStop(0, '#070b14');
    bgGrad.addColorStop(1, '#0e172a');
    ctx.fillStyle = bgGrad;
    ctx.beginPath();
    ctx.roundRect(10, 10, 1004, 680, 24);
    ctx.fill();

    // Subtle emerald border
    ctx.strokeStyle = 'rgba(34, 197, 94, 0.55)';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Header banner
    ctx.fillStyle = 'rgba(34, 197, 94, 0.16)';
    ctx.beginPath();
    ctx.roundRect(10, 10, 1004, 85, [24, 24, 0, 0]);
    ctx.fill();

    // Header Title
    ctx.fillStyle = '#22c55e';
    ctx.font = 'bold 26px Outfit, sans-serif';
    ctx.fillText('🌾 AGROVERSE · MISSION DIRECTIVE', 40, 58);

    // Scene Pill Badge
    ctx.fillStyle = 'rgba(56, 189, 248, 0.2)';
    ctx.beginPath();
    ctx.roundRect(740, 26, 240, 44, 12);
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 22px Outfit, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(s.missionNum, 860, 56);
    ctx.textAlign = 'left';

    // Mission Title
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 40px Outfit, sans-serif';
    ctx.fillText(s.missionTitle, 40, 155);

    // Objective description
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '26px Outfit, sans-serif';
    this.wrapText(ctx, s.missionObjective, 40, 205, 940, 36);

    // Progress Bar
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.roundRect(40, 320, 944, 26, 13);
    ctx.fill();

    const progWidth = Math.max(24, Math.min(944, 944 * (s.missionProgress || 0.1)));
    const progGrad = ctx.createLinearGradient(40, 0, 40 + progWidth, 0);
    progGrad.addColorStop(0, '#22c55e');
    progGrad.addColorStop(1, '#38bdf8');
    ctx.fillStyle = progGrad;
    ctx.beginPath();
    ctx.roundRect(40, 320, progWidth, 26, 13);
    ctx.fill();

    // Progress Meta (Step on left, XP reward on right)
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 22px Outfit, sans-serif';
    ctx.fillText(s.missionStep, 40, 385);

    ctx.fillStyle = '#f59e0b';
    ctx.font = 'bold 24px Outfit, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(s.missionXp, 984, 385);
    ctx.textAlign = 'left';

    // Bottom Area: Contextual Proximity Action Prompt or Controls
    if (s.actionPromptVisible && s.actionPrompt) {
      // Action prompt highlight card
      ctx.fillStyle = 'rgba(34, 197, 94, 0.18)';
      ctx.beginPath();
      ctx.roundRect(40, 430, 944, 220, 18);
      ctx.fill();
      ctx.strokeStyle = '#22c55e';
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.fillStyle = '#4ade80';
      ctx.font = 'bold 24px Outfit, sans-serif';
      ctx.fillText('⚡ NEARBY INTERACTION:', 70, 480);

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 30px Outfit, sans-serif';
      this.wrapText(ctx, s.actionPrompt, 70, 535, 880, 40);
    } else {
      // Default VR shortcuts card
      ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
      ctx.beginPath();
      ctx.roundRect(40, 430, 944, 220, 18);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#22c55e';
      ctx.font = 'bold 22px Outfit, sans-serif';
      ctx.fillText('🎮 VR CONTROLS & SHORTCUTS:', 70, 475);

      ctx.fillStyle = '#f8fafc';
      ctx.font = '22px Outfit, sans-serif';
      ctx.fillText('• Follow the glowing 3D beacon in the farmyard.', 70, 520);
      ctx.fillText('• Press [A] or Grip on controllers to enter/exit machinery.', 70, 560);
      ctx.fillText('• Left stick: Move/Drive • Right stick: Snap Turn & Teleport.', 70, 600);
    }

    this.leftPanelObj.texture.needsUpdate = true;
  }

  renderRightHandPanel() {
    const ctx = this.rightPanelObj?.ctx;
    if (!ctx) return;
    const s = this.state;

    ctx.clearRect(0, 0, 1024, 700);

    // Background gradient: sleek dark cyber-glass
    const bgGrad = ctx.createLinearGradient(0, 0, 0, 700);
    bgGrad.addColorStop(0, '#070b14');
    bgGrad.addColorStop(1, '#0e172a');
    ctx.fillStyle = bgGrad;
    ctx.beginPath();
    ctx.roundRect(10, 10, 1004, 680, 24);
    ctx.fill();

    // Subtle cyan border
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Header banner
    ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
    ctx.beginPath();
    ctx.roundRect(10, 10, 1004, 85, [24, 24, 0, 0]);
    ctx.fill();

    // RTK Status
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.arc(45, 52, 9, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 24px Outfit, sans-serif';
    ctx.fillText('FARM TELEMETRY · RTK 2.1cm', 68, 58);

    // Time & Weather Badge
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.beginPath();
    ctx.roundRect(740, 26, 240, 44, 12);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 22px Outfit, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`☀️ ${s.time || '02:30 PM'}`, 860, 56);
    ctx.textAlign = 'left';

    // 4 Primary Gauges in 2x2 Grid
    const drawCard = (x, y, w, h, label, val, sublabel, color = '#22c55e') => {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 14);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#94a3b8';
      ctx.font = 'bold 18px Outfit, sans-serif';
      ctx.fillText(label, x + 20, y + 36);

      ctx.fillStyle = color;
      ctx.font = 'bold 36px Outfit, sans-serif';
      ctx.fillText(val, x + 20, y + 84);

      if (sublabel) {
        ctx.fillStyle = '#64748b';
        ctx.font = '19px Outfit, sans-serif';
        ctx.fillText(sublabel, x + 20, y + 118);
      }
    };

    // Capital / Money
    drawCard(40, 110, 450, 140, 'CAPITAL & FUNDS', s.money, 'Farm Liquid Assets', '#22c55e');

    // Farmer Rank & XP
    const levelText = s.level.includes('·') ? s.level.split('·')[0].trim() : s.level;
    drawCard(534, 110, 450, 140, 'OPERATOR RANK', levelText, s.xp, '#f59e0b');

    // Machinery / Speed
    if (s.vehicleActive) {
      drawCard(40, 270, 450, 140, 'GROUND SPEED', `${s.vehicleSpeed} km/h`, `${s.vehicleRpm} RPM · GEAR ${s.vehicleGear}`, '#38bdf8');
      drawCard(534, 270, 450, 140, 'FIELD / HITCH', s.vehicleHitch, `Coverage: ${s.vehicleCoverage}`, '#22c55e');
    } else {
      drawCard(40, 270, 450, 140, 'FLEET STATUS', 'PARKED (READY)', 'John Deere 8530 in Yard', '#38bdf8');
      drawCard(534, 270, 450, 140, 'SOIL & WEATHER', '68% MOISTURE', 'Sunny · Optimal Tillage', '#22c55e');
    }

    // Bottom Area: Radio Toast or Fleet Info
    if (s.instructorToastTimer > 0 && s.instructorToast) {
      // Glowing radio alert
      ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
      ctx.beginPath();
      ctx.roundRect(40, 430, 944, 220, 18);
      ctx.fill();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 22px Outfit, sans-serif';
      ctx.fillText('📻 AGRONOMY RADIO DISPATCH // 142.85 MHz', 70, 475);

      ctx.fillStyle = '#ffffff';
      ctx.font = '24px Outfit, sans-serif';
      this.wrapText(ctx, s.instructorToast, 70, 525, 880, 36);
    } else {
      // Normal telemetry footer
      ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
      ctx.beginPath();
      ctx.roundRect(40, 430, 944, 220, 18);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 22px Outfit, sans-serif';
      ctx.fillText('🚜 MACHINERY FLEET SPECIFICATIONS:', 70, 475);

      ctx.fillStyle = '#cbd5e1';
      ctx.font = '21px Outfit, sans-serif';
      ctx.fillText('• John Deere 8530 Tractor: 330 HP PowerTech Plus Engine', 70, 520);
      ctx.fillText('• Heavy Field Cultivator: 3-Shank 20cm deep soil fracturing', 70, 560);
      ctx.fillText('• Combine Harvester: 5.5m Cutting Header & Threshing Drum', 70, 600);
    }

    this.rightPanelObj.texture.needsUpdate = true;
  }

  wrapText(ctx, text, x, y, maxWidth, lineHeight) {
    if (!text) return;
    const words = text.split(' ');
    let line = '';
    let currY = y;

    for (let n = 0; n < words.length; n++) {
      const testLine = line + words[n] + ' ';
      const metrics = ctx.measureText(testLine);
      const testWidth = metrics.width;
      if (testWidth > maxWidth && n > 0) {
        ctx.fillText(line, x, currY);
        line = words[n] + ' ';
        currY += lineHeight;
      } else {
        line = testLine;
      }
    }
    ctx.fillText(line, x, currY);
  }

  updateStats(level, money, xp, time, timescale) {
    let changed = false;
    if (level && this.state.level !== level) { this.state.level = level; changed = true; }
    if (money && this.state.money !== money) { this.state.money = money; changed = true; }
    if (xp && this.state.xp !== xp) { this.state.xp = xp; changed = true; }
    if (time && this.state.time !== time) { this.state.time = time; changed = true; }
    if (timescale && this.state.timescale !== timescale) { this.state.timescale = timescale; changed = true; }

    if (changed) {
      this.renderRightHandPanel();
    }
  }

  updateMission(scene, totalScenes = 15) {
    this.state.missionNum = `SCENE ${String(scene.index + 1).padStart(2, '0')} / ${totalScenes}`;
    this.state.missionTitle = scene.title || 'Farming Objective';
    this.state.missionObjective = scene.objective || '';
    this.state.missionStep = scene.step || scene.hint || 'Proceed to objective';
    this.state.missionXp = `+${scene.xpReward || 100} XP`;
    this.state.missionProgress = (scene.index + 1) / totalScenes;
    this.renderLeftHandPanel();
  }

  updateVehicleTelemetry(tel, isMounted, vehicleName) {
    const wasActive = this.state.vehicleActive;
    this.state.vehicleActive = Boolean(isMounted);

    if (vehicleName) this.state.vehicleName = vehicleName;
    if (tel) {
      this.state.vehicleSpeed = tel.speed || '0.0';
      this.state.vehicleRpm = tel.rpm || 850;
      this.state.vehicleGear = tel.gear || 'D';
      this.state.vehicleCoverage = `${tel.coverage !== undefined ? tel.coverage : (tel.tankPercent !== undefined ? tel.tankPercent : 0)}%`;
      this.state.vehicleHitch = tel.hasImplement ? 'ATTACHED' : 'DISCONNECTED';
    }

    const now = performance.now();
    if (now - this.lastTelemetryUpdate > 120 || wasActive !== this.state.vehicleActive) {
      this.lastTelemetryUpdate = now;
      this.renderRightHandPanel();
    }
  }

  updateActionPrompt(text, isVisible) {
    const cleanText = text ? text.replace(/<[^>]*>?/gm, '').trim() : '';
    if (this.state.actionPrompt !== cleanText || this.state.actionPromptVisible !== isVisible) {
      this.state.actionPrompt = cleanText;
      this.state.actionPromptVisible = isVisible;
      this.renderLeftHandPanel();
    }
  }

  showInstructorToast(text, duration = 8.0) {
    this.state.instructorToast = text ? text.replace(/<[^>]*>?/gm, '').trim() : '';
    this.state.instructorToastTimer = duration;
    this.renderRightHandPanel();
  }

  update(delta) {
    // Dynamically ensure panels are mounted to controller grips whenever WebXR is active
    this.updateMounting();

    if (this.state.instructorToastTimer > 0) {
      this.state.instructorToastTimer -= delta;
      if (this.state.instructorToastTimer <= 0) {
        this.renderRightHandPanel();
      }
    }
  }

  toggleVisibility() {
    this._isVisible = !this._isVisible;
    this.root.visible = this._isVisible;
    return this._isVisible;
  }
}
