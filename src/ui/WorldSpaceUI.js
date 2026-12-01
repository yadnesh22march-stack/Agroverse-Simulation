/**
 * AgroVerse VR — 3D World-Space UI & VR Left-Wrist Tablet System
 * High-DPI CanvasTexture UI panels raycastable with IWSDK controller lasers
 * and direct tactile hand pokes.
 */

import * as THREE from 'three';

export class WorldSpaceUI {
  constructor(scene, iwsdk, audio) {
    this.scene = scene;
    this.iwsdk = iwsdk;
    this.audio = audio;

    this.interactivePanels = [];

    // Hand UI is now exclusively handled by VRHUDSystem dual hand displays
    this.wristTablet = null;

    // Stationary Farm Information Station Billboard in Yard
    this.billboardStation = this.createFarmStationBillboard();
    this.scene.add(this.billboardStation);
  }

  createFarmStationBillboard() {
    const stationGroup = new THREE.Group();
    stationGroup.name = 'FarmInfoStation';

    // Sturdy steel support pylons
    const legGeo = new THREE.CylinderGeometry(0.07, 0.07, 2.3, 16);
    const legMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.8,
      roughness: 0.2
    });

    const legL = new THREE.Mesh(legGeo, legMat);
    legL.position.set(-1.4, 1.15, 0);
    stationGroup.add(legL);

    const legR = new THREE.Mesh(legGeo, legMat);
    legR.position.set(1.4, 1.15, 0);
    stationGroup.add(legR);

    // Ground mounting footplates
    const footGeo = new THREE.BoxGeometry(0.35, 0.05, 0.35);
    const footL = new THREE.Mesh(footGeo, legMat);
    footL.position.set(-1.4, 0.025, 0);
    stationGroup.add(footL);

    const footR = new THREE.Mesh(footGeo, legMat);
    footR.position.set(1.4, 0.025, 0);
    stationGroup.add(footR);

    // Board back chassis with neon green accent border
    const boardGeo = new THREE.BoxGeometry(3.0, 1.7, 0.08);
    const boardMat = new THREE.MeshStandardMaterial({
      color: 0x090d16,
      metalness: 0.7,
      roughness: 0.3
    });
    const board = new THREE.Mesh(boardGeo, boardMat);
    board.position.set(0, 1.85, 0);
    stationGroup.add(board);

    // Glowing border frame
    const borderGeo = new THREE.BoxGeometry(3.04, 1.74, 0.02);
    const borderMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
    const border = new THREE.Mesh(borderGeo, borderMat);
    border.position.set(0, 1.85, -0.01);
    stationGroup.add(border);

    // Ultra High-DPI 2048x1152 Screen Display
    const canvas = document.createElement('canvas');
    canvas.width = 2048;
    canvas.height = 1152;
    const ctx = canvas.getContext('2d');
    this.billboardCanvas = canvas;
    this.billboardCtx = ctx;

    const texture = new THREE.CanvasTexture(canvas);
    texture.anisotropy = 16;
    this.billboardTexture = texture;

    const screenGeo = new THREE.PlaneGeometry(2.9, 1.6);
    const screenMat = new THREE.MeshBasicMaterial({ map: texture });
    const screen = new THREE.Mesh(screenGeo, screenMat);
    screen.position.set(0, 1.85, 0.045);
    stationGroup.add(screen);
    this.billboardScreen = screen;

    // Positioned directly in front of player spawn (spawn is at [0, 1.6, 5])
    stationGroup.position.set(1.6, 0.0, 2.2);
    stationGroup.rotation.y = -Math.PI * 0.12;

    this.renderBillboardCanvas();

    return stationGroup;
  }


  // Safety no-op for any external calls (wrist displays now handled by VRHUDSystem)
  renderWristCanvas() {}

  renderBillboardCanvas(isInVR = null) {
    const ctx = this.billboardCtx;
    if (!ctx) return;

    if (isInVR === null) {
      isInVR = Boolean(this.iwsdk && this.iwsdk.isInVR);
    }

    // Dark high-tech carbon canvas
    ctx.fillStyle = '#0a0f1d';
    ctx.fillRect(0, 0, 2048, 1152);

    // Subtle background grid
    ctx.strokeStyle = 'rgba(34, 197, 94, 0.07)';
    ctx.lineWidth = 1;
    for (let x = 0; x < 2048; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 1152);
      ctx.stroke();
    }
    for (let y = 0; y < 1152; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(2048, y);
      ctx.stroke();
    }

    // Top Header Banner
    const grad = ctx.createLinearGradient(0, 0, 2048, 0);
    grad.addColorStop(0, '#0f172a');
    grad.addColorStop(0.5, '#1e293b');
    grad.addColorStop(1, '#0f172a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 2048, 140);

    ctx.strokeStyle = '#22c55e';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 140);
    ctx.lineTo(2048, 140);
    ctx.stroke();

    // Brand and Title
    ctx.fillStyle = '#22c55e';
    ctx.font = 'bold 54px Outfit, sans-serif';
    ctx.fillText('AGROVERSE VR — MASTER BRIEFING STATION', 60, 75);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '26px Outfit, sans-serif';
    ctx.fillText("The Farmer's Journey | Interactive Field & Machinery Simulator | Meta Quest 3S (6DoF) & PC", 60, 118);

    // Status Badges
    const drawBadge = (x, text, color, isHighlight = false) => {
      ctx.fillStyle = isHighlight ? 'rgba(34, 197, 94, 0.22)' : 'rgba(15, 23, 42, 0.85)';
      ctx.beginPath();
      ctx.roundRect(x, 45, 230, 50, 25);
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.fillStyle = color;
      ctx.font = 'bold 21px Outfit, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(text, x + 115, 78);
      ctx.textAlign = 'left';
    };

    drawBadge(1270, isInVR ? '● VR: QUEST 3S' : '● MODE: DESKTOP', isInVR ? '#22c55e' : '#38bdf8', isInVR);
    drawBadge(1520, '● RTK GPS: ONLINE', '#22c55e');
    drawBadge(1770, '● SIM: ACTIVE', '#38bdf8');

    // 3 Major Presentation Columns
    const drawCard = (x, y, w, h, title, icon, tag = '') => {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 16);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Card Header
      ctx.fillStyle = 'rgba(34, 197, 94, 0.14)';
      ctx.beginPath();
      ctx.roundRect(x, y, w, 70, [16, 16, 0, 0]);
      ctx.fill();

      ctx.fillStyle = '#22c55e';
      ctx.font = 'bold 30px Outfit, sans-serif';
      ctx.fillText(`${icon} ${title}`, x + 24, y + 48);

      if (tag) {
        ctx.fillStyle = '#38bdf8';
        ctx.font = 'bold 18px Outfit, sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(tag, x + w - 24, y + 48);
        ctx.textAlign = 'left';
      }
    };

    // --- COLUMN 1: VR CONTROLS & META QUEST 3S RIG ---
    drawCard(60, 180, 600, 910, 'VR CONTROLS & SHORTCUTS', '🎮', '🥽 META QUEST 3S');

    let cy = 276;
    const drawVRKeybind = (vrPill, actionName, vrDesc, pcEquiv, pillColor = '#0284c7', pillBorder = '#38bdf8') => {
      // VR Button Pill
      ctx.fillStyle = pillColor;
      ctx.beginPath();
      ctx.roundRect(85, cy - 22, 145, 34, 10);
      ctx.fill();
      ctx.strokeStyle = pillBorder;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 18px Outfit, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(vrPill, 157, cy + 3);
      ctx.textAlign = 'left';

      // Action Title
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 20px Outfit, sans-serif';
      ctx.fillText(actionName, 245, cy - 1);

      // VR Action Description
      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 15px Outfit, sans-serif';
      ctx.fillText(vrDesc, 245, cy + 18);

      // PC Equivalent badge on right
      if (pcEquiv) {
        ctx.fillStyle = '#94a3b8';
        ctx.font = '13px Outfit, sans-serif';
        ctx.fillText(`(PC: ${pcEquiv})`, 245, cy + 33);
      }

      cy += 58;
    };

    drawVRKeybind('🕹️ L-Thumbstick', 'Walk / Drive Steer', 'Push to Move or Steer • Click to Sprint', '[W][A][S][D] + [Shift]');
    drawVRKeybind('🕹️ R-Thumbstick', 'Snap Turn & Teleport', 'Flick L/R to Turn 45° • Push for Teleport Arc', 'Mouse Look');
    drawVRKeybind('🔘 Button [A]', 'Cabin & Hitch Pin', 'Board/Exit Cabin • Hitch/Detach Tool', '[F] Cabin / [H] Hitch', '#15803d', '#4ade80');
    drawVRKeybind('🔘 Button [B]', 'Lower Plow / Valves', 'Deploy Cultivator Blades • Open Water Valve', '[E] / [G] Lower Plow', '#b45309', '#f59e0b');
    drawVRKeybind('🔘 Button [X]', 'Camera POV Mode', 'Switch 1st-Person Cabin & 3rd-Person Chase', '[C] Camera POV', '#0284c7', '#38bdf8');
    drawVRKeybind('🔘 Button [Y]', 'Dashboard & Tablet', 'Summon Left-Wrist Tablet & Soil Telemetry', '[Tab] Dashboard', '#4f46e5', '#818cf8');
    drawVRKeybind('✊ Squeeze Grip', 'Physical Hand Grip', 'Reach to Door Handle, Wheel, or Hitch Pin', 'Proximity Prompt', '#047857', '#34d399');
    drawVRKeybind('👉 Index Trigger', 'Laser Pointer Click', 'Aim Green Beam and Pull Trigger to Select UI', 'Mouse Click', '#0369a1', '#38bdf8');

    // Quick Step Box
    ctx.fillStyle = 'rgba(56, 189, 248, 0.12)';
    ctx.beginPath();
    ctx.roundRect(85, cy + 4, 550, 160, 14);
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 22px Outfit, sans-serif';
    ctx.fillText('⚡ IMMEDIATE FIRST STEP (VR & PC):', 110, cy + 36);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '19px Outfit, sans-serif';
    ctx.fillText('1. Walk toward the John Deere 8530 in yard.', 110, cy + 68);
    ctx.fillText('2. Follow the glowing golden waypoint beacon.', 110, cy + 98);

    ctx.fillStyle = '#4ade80';
    ctx.font = 'bold 19px Outfit, sans-serif';
    ctx.fillText('3. Stand at cabin door: Press [A] button or Grip to board! (PC: [F])', 110, cy + 130);

    // --- COLUMN 2: 13-SCENE FARMING JOURNEY ---
    drawCard(690, 180, 660, 910, "THE FARMER'S JOURNEY (13 SCENES)", '🌾');

    const scenes = [
      { num: '01', title: 'Welcome to AgroVerse', status: 'Active (Current)' },
      { num: '02', title: 'Farm Orientation & Fleet Inspection', status: 'Next' },
      { num: '03', title: 'Tractor Cabin Operation Training', status: 'Locked' },
      { num: '04', title: 'Soil Science & Digital Probe Testing', status: 'Locked' },
      { num: '05', title: 'Primary Tillage & Field Plowing', status: 'Locked' },
      { num: '06', title: 'Precision Seed Planting (Winter Wheat)', status: 'Locked' },
      { num: '07', title: 'Smart Irrigation & Sprinkler Valve', status: 'Locked' },
      { num: '08', title: 'Accelerated Phenology Growth (5x/10x)', status: 'Locked' },
      { num: '09', title: 'Integrated Crop Protection & Nutrition', status: 'Locked' },
      { num: '10', title: 'Combine Harvester Cutting & Threshing', status: 'Locked' },
      { num: '11', title: 'Grain Logistics & Commodity Market', status: 'Locked' },
      { num: '12', title: 'Agricultural Science Knowledge Challenge', status: 'Locked' },
      { num: '13', title: 'Autonomous AG-Drone Crop Health Survey', status: 'Locked' },
      { num: '14', title: 'Master Farmer Certification Award', status: 'Locked' }
    ];

    let sy = 285;
    scenes.forEach((sc) => {
      const isCurrent = sc.status.includes('Active');
      ctx.fillStyle = isCurrent ? '#22c55e' : '#64748b';
      ctx.font = 'bold 22px Outfit, sans-serif';
      ctx.fillText(sc.num, 720, sy);

      ctx.fillStyle = isCurrent ? '#ffffff' : '#cbd5e1';
      ctx.font = isCurrent ? 'bold 23px Outfit, sans-serif' : '22px Outfit, sans-serif';
      ctx.fillText(sc.title, 770, sy);

      // Status pill
      ctx.fillStyle = isCurrent ? 'rgba(34, 197, 94, 0.25)' : 'rgba(100, 116, 139, 0.15)';
      ctx.beginPath();
      ctx.roundRect(1170, sy - 20, 150, 30, 15);
      ctx.fill();

      ctx.fillStyle = isCurrent ? '#4ade80' : '#94a3b8';
      ctx.font = 'bold 17px Outfit, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(sc.status, 1245, sy + 1);
      ctx.textAlign = 'left';

      sy += 58;
    });

    // --- COLUMN 3: FLEET SPECIFICATIONS & SOIL SCIENCE ---
    drawCard(1380, 180, 608, 910, 'MACHINERY & SOIL SCIENCE', '🚜');

    let fy = 290;
    const drawSpec = (name, detail, color = '#22c55e') => {
      ctx.fillStyle = color;
      ctx.font = 'bold 24px Outfit, sans-serif';
      ctx.fillText(name, 1410, fy);

      ctx.fillStyle = '#cbd5e1';
      ctx.font = '21px Outfit, sans-serif';
      ctx.fillText(detail, 1410, fy + 32);

      fy += 80;
    };

    drawSpec('🚜 John Deere 8530 Tractor', '330 HP PowerTech Plus Engine • 16-speed AutoPowr');
    drawSpec('⚙️ Heavy Field Cultivator', '3-Shank 20cm deep tillage • Residue incorporation');
    drawSpec('🌾 Multi-Crop Combine Harvester', '5.5m Cutting Header • High-inertia threshing drum');
    drawSpec('🚛 Agricultural Grain Trolley', 'High-capacity dual-axle bed with rear dumping tailgate');
    drawSpec('💧 Smart Irrigation Station', 'Impact sprinkler network • Target 65-75% moisture', '#38bdf8');

    // Scientific Tip Box
    ctx.fillStyle = 'rgba(245, 158, 11, 0.12)';
    ctx.beginPath();
    ctx.roundRect(1410, fy + 20, 548, 200, 12);
    ctx.fill();
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#f59e0b';
    ctx.font = 'bold 24px Outfit, sans-serif';
    ctx.fillText('🌱 AGRONOMY TIP FOR WINTER WHEAT:', 1435, fy + 60);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '21px Outfit, sans-serif';
    ctx.fillText('• Optimal planting depth: 3.5 to 4.0 cm.', 1435, fy + 100);
    ctx.fillText('• Till at 15-20cm to fracture hardpans.', 1435, fy + 135);
    ctx.fillText('• Harvest moisture content: 13-14% for storage.', 1435, fy + 170);

    this.billboardTexture.needsUpdate = true;
  }
}

