/**
 * AgroVerse VR — Autonomous Precision Agricultural Drone System ("AG-DRONE X4")
 * Simulates high-tech autonomous crop scouting, NDVI multispectral health mapping,
 * dual-kiosk ground telemetry terminals (Flight Operations & Bio-Matrix Crop Health),
 * spinning rotor aerodynamics, realistic flight physics, holographic ground scanner,
 * and ground control console with interactive Launch / Land controls.
 */

import * as THREE from 'three';

export class AgriculturalDroneSystem {
  constructor(scene, audioManager, envScene = null) {
    this.scene = scene;
    this.audio = audioManager;
    this.envScene = envScene;

    this.homePosition = new THREE.Vector3(40.30, 1.066, 9.70);
    this.flightAltitude = 7.5; // meters above ground for clear crop canopy scouting
    this.flightSpeed = 7.2; // m/s
    this.state = 'LANDED'; // 'LANDED', 'TAKEOFF', 'SURVEYING', 'RETURNING', 'LANDING'

    this.telemetry = {
      state: 'LANDED',
      altitude: 0.0,
      battery: 98,
      ndviScore: 0.86,
      task: 'Ready for Launch'
    };

    // Live Agronomic Bio-Matrix for Crop Growth & Vitality
    this.cropMetrics = {
      ndvi: 0.86,               // Normalized Difference Vegetation Index (0.0 to 1.0)
      moisture: 78.4,           // Soil Moisture & Canopy Hydration (%)
      chlorophyll: 49.2,        // Leaf Chlorophyll / Nitrogen Index (SPAD)
      thermal: 21.4,            // Canopy Transpiration Temperature (°C)
      pestRisk: 1.2,            // Pathogen & Weed Stress (%)
      yieldProjection: 8.8,     // Projected Yield (tons/hectare)
      growthStage: 'Vegetative Canopy Peak',
      canopyCover: 94.2,        // Leaf Area Index / Canopy Coverage (%)
      photosynthesis: 'Optimal',
      activeSector: 'Sector 2 (Green Canopy)'
    };

    this.scanProgress = 0.0; // 0 to 100%
    this.hasCompletedSurvey = false;
    this.lastMatrixRenderTime = 0;

    // Precision flight waypoints specifically scanning across the green plant & crop rows (X: 2..41, Z: 16..43)
    this.surveyWaypoints = [
      new THREE.Vector3(36.0, 7.8, 18.0), // Enter over South-East green crop canopy
      new THREE.Vector3(36.0, 8.0, 39.0), // Scan North-South along eastern green row
      new THREE.Vector3(26.0, 8.0, 40.0), // Transect across lush center green crops
      new THREE.Vector3(26.0, 7.8, 18.5), // Scan South along center row
      new THREE.Vector3(16.0, 8.0, 19.0), // Move to western green crop row
      new THREE.Vector3(16.0, 8.2, 39.5), // Scan North along western green row
      new THREE.Vector3(6.0,  8.0, 35.0), // Far west green edge check
      new THREE.Vector3(6.0,  7.8, 20.0), // Far west green edge scan
      new THREE.Vector3(22.0, 8.2, 28.0)  // Central hover & comprehensive canopy synthesis
    ];
    this.currentWaypointIndex = 0;

    // Propeller rotors
    this.rotors = [];
    this.rotorSpinSpeed = 0.0;
    this.targetRotorSpeed = 0.0;

    // Multispectral NDVI Thermal Heatmap & Bio-Mineral Anomaly Easter Egg System
    this.isNDVIMode = false;
    this.ndviOpacity = 0.0;
    this.isSecretAnomalyDiscovered = false;
    this.secretAnomalyPosition = new THREE.Vector3(26.5, 0.18, 28.0);
    this.onAnomalyDiscovered = null;

    // Emergency Red Button & Thermal Scanning State (OFF by default)
    this.isThermalScanningActive = false;
    this.isRedButtonPressed = false;
    this.redButtonPosition = new THREE.Vector3(41.8, 0.02, 6.2);
    this.isAnomalyRising = false;
    this.anomalyRiseProgress = 0.0;
    this.player = null;

    this.setupDroneMesh();
    this.setupNDVIFalseColorHeatmap();
    this.setupGroundControlConsole();
    this.setupRedThermalButton();
  }

  setupDroneMesh() {
    // 1. Create root container for drone flight rig at home position
    this.droneRoot = new THREE.Group();
    this.droneRoot.name = 'AgroDrone_FlightRig';
    this.droneRoot.position.copy(this.homePosition);
    this.scene.add(this.droneRoot);

    // 2. Locate the existing environmental drone model in scene (Cylinder077 / Cylinder.077)
    let existingDrone = null;
    if (this.envScene) {
      existingDrone = this.envScene.getObjectByName('Cylinder077') || 
                      this.envScene.getObjectByName('Cylinder.077');
      if (!existingDrone) {
        this.envScene.traverse((obj) => {
          if (!existingDrone && (obj.name === 'Cylinder077' || obj.name === 'Cylinder.077' || obj.name.includes('077'))) {
            existingDrone = obj;
          }
        });
      }
    }

    if (existingDrone) {
      console.log('Found full environmental drone mesh:', existingDrone.name);
      existingDrone.position.set(0, 0, 0);
      this.droneRoot.add(existingDrone);
    } else {
      // High-fidelity procedural quadcopter body (fuselage, 4 arms, motor nacelles, landing skids, camera gimbal)
      const podMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25, metalness: 0.75 });
      const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.85 });
      const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.3 });

      // Main fuselage avionics pod
      const podGeo = new THREE.CylinderGeometry(0.55, 0.65, 0.28, 8);
      const pod = new THREE.Mesh(podGeo, podMat);
      pod.castShadow = true;
      this.droneRoot.add(pod);

      // Top sensor dome
      const domeGeo = new THREE.SphereGeometry(0.38, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2);
      const dome = new THREE.Mesh(domeGeo, darkMat);
      dome.position.y = 0.14;
      this.droneRoot.add(dome);

      // 4 Heavy-duty carbon-composite tubular arms with motor housings & landing skids
      const armAngles = [Math.PI / 4, 3 * Math.PI / 4, 5 * Math.PI / 4, 7 * Math.PI / 4];
      armAngles.forEach((angle) => {
        const armGroup = new THREE.Group();
        armGroup.rotation.y = angle;

        // Arm spar
        const armGeo = new THREE.BoxGeometry(1.65, 0.07, 0.11);
        const arm = new THREE.Mesh(armGeo, podMat);
        arm.position.set(0.95, 0.05, 0);
        arm.castShadow = true;
        armGroup.add(arm);

        // Motor nacelle
        const nacelleGeo = new THREE.CylinderGeometry(0.19, 0.19, 0.24, 16);
        const nacelle = new THREE.Mesh(nacelleGeo, redMat);
        nacelle.position.set(1.75, 0.12, 0);
        nacelle.castShadow = true;
        armGroup.add(nacelle);

        // Landing skid leg
        const legGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.88, 8);
        const leg = new THREE.Mesh(legGeo, darkMat);
        leg.position.set(1.22, -0.38, 0);
        leg.rotation.z = Math.PI * 0.12;
        armGroup.add(leg);

        this.droneRoot.add(armGroup);
      });

      // Bottom 4K multispectral NDVI camera gimbal
      const gimbalGeo = new THREE.SphereGeometry(0.16, 16, 16);
      const gimbal = new THREE.Mesh(gimbalGeo, darkMat);
      gimbal.position.set(0, -0.22, 0.12);
      this.droneRoot.add(gimbal);
    }

    // 3. Attach 4 High-Speed Carbon Fiber Propeller Rotors
    this.rotorGroup = new THREE.Group();
    this.rotorGroup.name = 'DroneRotorAssembly';

    const bladeGeo = new THREE.BoxGeometry(1.35, 0.015, 0.07);
    const bladeMat = new THREE.MeshStandardMaterial({
      color: 0x090d16,
      roughness: 0.3,
      metalness: 0.85
    });

    const rotorOffsets = [
      new THREE.Vector3(1.24, 0.32, 1.24),
      new THREE.Vector3(-1.24, 0.32, 1.24),
      new THREE.Vector3(1.24, 0.32, -1.24),
      new THREE.Vector3(-1.24, 0.32, -1.24)
    ];

    rotorOffsets.forEach((pos, idx) => {
      const motor = new THREE.Group();
      motor.position.copy(pos);

      // Spinning blade hub
      const hub = new THREE.Mesh(bladeGeo, bladeMat);
      hub.castShadow = true;
      motor.add(hub);

      // Navigation LED strobe
      const ledGeo = new THREE.SphereGeometry(0.04, 16, 16);
      const ledColor = idx % 2 === 0 ? 0x22c55e : 0xef4444;
      const ledMat = new THREE.MeshBasicMaterial({ color: ledColor });
      const led = new THREE.Mesh(ledGeo, ledMat);
      led.position.set(0, -0.05, 0);
      motor.add(led);

      this.rotors.push(hub);
      this.rotorGroup.add(motor);
    });

    this.droneRoot.add(this.rotorGroup);

    // 3. Holographic Downward Crop Scanning Laser Beam
    const scanGeo = new THREE.ConeGeometry(3.6, 7.6, 24, 1, true);
    scanGeo.rotateX(Math.PI);
    const scanMat = new THREE.MeshBasicMaterial({
      color: 0x10b981,
      transparent: true,
      opacity: 0.26,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    this.scanBeam = new THREE.Mesh(scanGeo, scanMat);
    this.scanBeam.position.set(0, -3.8, 0);
    this.scanBeam.visible = false;
    this.droneRoot.add(this.scanBeam);

    // Dynamic scanning ring circle
    const ringGeo = new THREE.RingGeometry(3.3, 3.6, 32);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.75,
      side: THREE.DoubleSide
    });
    this.scanRing = new THREE.Mesh(ringGeo, ringMat);
    this.scanRing.position.set(0, -7.5, 0);
    this.droneRoot.add(this.scanRing);
    this.scanRing.visible = false;
  }

  setupNDVIFalseColorHeatmap() {
    // 1. Procedural High-Res Multispectral False-Color NDVI Canvas Texture
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 1024;
    const ctx = canvas.getContext('2d');

    // Base soil substrate
    ctx.fillStyle = '#09131d';
    ctx.fillRect(0, 0, 1024, 1024);

    // Subtle agronomic laser telemetry grid
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.18)';
    ctx.lineWidth = 1;
    const gridStep = 64;
    for (let x = 0; x <= 1024; x += gridStep) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 1024);
      ctx.stroke();
    }
    for (let y = 0; y <= 1024; y += gridStep) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(1024, y);
      ctx.stroke();
    }

    // False-Color Crop Rows with NDVI Spectral Signatures
    // 8 parallel rows spanning from X = 80 to 944
    const rowCount = 8;
    for (let i = 1; i <= rowCount; i++) {
      const cy = 60 + i * 105;

      // Soil furrow backing
      ctx.fillStyle = 'rgba(30, 41, 59, 0.65)';
      ctx.fillRect(50, cy - 32, 924, 64);

      // High-vitality crop row linear gradient (NDVI 0.78 - 0.94)
      const grad = ctx.createLinearGradient(60, 0, 964, 0);
      grad.addColorStop(0.00, 'rgba(16, 185, 129, 0.65)'); // Emerald
      grad.addColorStop(0.20, 'rgba(34, 197, 94, 0.85)');  // Lime green
      grad.addColorStop(0.45, 'rgba(6, 182, 212, 0.90)');  // Cyan moisture zone
      grad.addColorStop(0.70, 'rgba(34, 197, 94, 0.85)');  // Green
      grad.addColorStop(0.90, 'rgba(132, 204, 22, 0.75)'); // Lime
      grad.addColorStop(1.00, 'rgba(16, 185, 129, 0.60)');

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(60, cy - 24, 904, 48, 14);
      ctx.fill();

      // Core canopy ridge
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.fillRect(80, cy - 4, 864, 8);
    }

    // Multispectral moisture and canopy transpiration pools
    const pools = [
      { x: 320, y: 380, r: 160, col: 'rgba(6, 182, 212, 0.40)' },
      { x: 740, y: 720, r: 180, col: 'rgba(16, 185, 129, 0.45)' },
      { x: 260, y: 780, r: 140, col: 'rgba(34, 197, 94, 0.40)' }
    ];
    pools.forEach(p => {
      const rg = ctx.createRadialGradient(p.x, p.y, 10, p.x, p.y, p.r);
      rg.addColorStop(0, p.col);
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    });

    // The Secret Glacial Bio-Mineral Anomaly Hotspot
    // Located at (normX: 0.645, normZ: 0.464) -> (660, 475) on canvas
    const ax = 660, ay = 475;
    const anomGrad = ctx.createRadialGradient(ax, ay, 4, ax, ay, 95);
    anomGrad.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
    anomGrad.addColorStop(0.2, 'rgba(6, 214, 160, 0.95)'); // Radiant turquoise
    anomGrad.addColorStop(0.5, 'rgba(168, 85, 247, 0.85)'); // Electric purple
    anomGrad.addColorStop(0.8, 'rgba(217, 70, 239, 0.50)'); // Magenta
    anomGrad.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');

    ctx.fillStyle = anomGrad;
    ctx.beginPath();
    ctx.arc(ax, ay, 95, 0, Math.PI * 2);
    ctx.fill();

    // High-tech target reticle over anomaly
    ctx.strokeStyle = '#06d6a0';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(ax, ay, 38, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(ax, ay, 58, 0, Math.PI * 2);
    ctx.stroke();

    // Crosshair lines
    ctx.beginPath();
    ctx.moveTo(ax - 70, ay); ctx.lineTo(ax + 70, ay);
    ctx.moveTo(ax, ay - 70); ctx.lineTo(ax, ay + 70);
    ctx.stroke();

    // Hotspot text tag
    ctx.fillStyle = '#06d6a0';
    ctx.font = 'bold 18px Outfit, monospace';
    ctx.fillText('ANOMALY #98: BIO-MINERAL SPIKE (NDVI 0.98)', ax - 160, ay + 82);

    // Technical HUD watermark & NDVI legend
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.font = 'bold 22px Outfit, sans-serif';
    ctx.fillText('AG-DRONE X4 // MULTISPECTRAL CANOPY REFLECTANCE (NDVI)', 40, 48);

    // Legend gradient bar
    const legGrad = ctx.createLinearGradient(40, 0, 440, 0);
    legGrad.addColorStop(0.0, '#b45309'); // Brown (bare/stress)
    legGrad.addColorStop(0.3, '#eab308'); // Yellow (moderate)
    legGrad.addColorStop(0.6, '#22c55e'); // Green (healthy)
    legGrad.addColorStop(0.85, '#06b6d4'); // Cyan (high vigour)
    legGrad.addColorStop(1.0, '#a855f7'); // Violet (hyper-vital anomaly)

    ctx.fillStyle = legGrad;
    ctx.fillRect(40, 970, 400, 14);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.strokeRect(40, 970, 400, 14);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '14px Outfit, sans-serif';
    ctx.fillText('NDVI 0.1 (STRESS)', 40, 1004);
    ctx.fillText('0.5 (MODERATE)', 170, 1004);
    ctx.fillText('0.85 (OPTIMAL)', 310, 1004);
    ctx.fillText('0.98+ (BIO-HOTSPOT)', 410, 1004);

    // 2. Three.js Texture & Ground Projection Plane
    this.ndviTexture = new THREE.CanvasTexture(canvas);
    this.ndviTexture.wrapS = THREE.ClampToEdgeWrapping;
    this.ndviTexture.wrapT = THREE.ClampToEdgeWrapping;

    const planeGeo = new THREE.PlaneGeometry(38.0, 28.0);
    planeGeo.rotateX(-Math.PI / 2);
    const planeMat = new THREE.MeshBasicMaterial({
      map: this.ndviTexture,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      blending: THREE.NormalBlending
    });

    this.ndviPlane = new THREE.Mesh(planeGeo, planeMat);
    // Center of Field 2 green crop canopy (X: 2..40, Z: 15..43)
    this.ndviPlane.position.set(21.0, 0.17, 29.0);
    this.ndviPlane.visible = false;
    this.scene.add(this.ndviPlane);

    // 3. 3D Holographic Bio-Mineral Anomaly in the scene
    this.setupAnomalyBeacon();
  }

  setupAnomalyBeacon() {
    this.anomalyGroup = new THREE.Group();
    this.anomalyGroup.name = 'AncientBioMineralAnomaly';
    // Buried underground initially until emergency red switch is activated!
    this.anomalyGroup.position.set(this.secretAnomalyPosition.x, -3.2, this.secretAnomalyPosition.z);
    this.anomalyGroup.visible = false;
    this.scene.add(this.anomalyGroup);

    // Concentric ground scan ring
    const groundRingGeo = new THREE.RingGeometry(1.1, 1.45, 32);
    groundRingGeo.rotateX(-Math.PI / 2);
    const groundRingMat = new THREE.MeshBasicMaterial({
      color: 0x06d6a0,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.8
    });
    this.anomalyGroundRing = new THREE.Mesh(groundRingGeo, groundRingMat);
    this.anomalyGroundRing.position.y = 0.02;
    this.anomalyGroup.add(this.anomalyGroundRing);

    // Inner glowing disc
    const innerDiscGeo = new THREE.CircleGeometry(1.08, 32);
    innerDiscGeo.rotateX(-Math.PI / 2);
    const innerDiscMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.4,
      side: THREE.DoubleSide
    });
    this.anomalyInnerDisc = new THREE.Mesh(innerDiscGeo, innerDiscMat);
    this.anomalyInnerDisc.position.y = 0.015;
    this.anomalyGroup.add(this.anomalyInnerDisc);

    // Vertical translucent soaring light pillar (visible across farm once unsealed)
    const pillarGeo = new THREE.CylinderGeometry(0.12, 0.75, 26.0, 16, 1, true);
    const pillarMat = new THREE.MeshBasicMaterial({
      color: 0x06d6a0,
      transparent: true,
      opacity: 0.38,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    this.anomalyPillar = new THREE.Mesh(pillarGeo, pillarMat);
    this.anomalyPillar.position.y = 13.0;
    this.anomalyGroup.add(this.anomalyPillar);

    // Floating Ancient Bio-Mineral Crystal (Octahedron)
    const crystalGeo = new THREE.OctahedronGeometry(0.45, 0);
    this.crystalMat = new THREE.MeshStandardMaterial({
      color: 0x06d6a0,
      emissive: 0x06d6a0,
      emissiveIntensity: 0.65,
      metalness: 0.9,
      roughness: 0.15
    });
    this.anomalyCrystal = new THREE.Mesh(crystalGeo, this.crystalMat);
    this.anomalyCrystal.position.y = 1.35;
    this.anomalyCrystal.castShadow = true;
    this.anomalyGroup.add(this.anomalyCrystal);

    // Orbiting holographic nano rings
    const ringGeo1 = new THREE.TorusGeometry(0.65, 0.018, 12, 32);
    const ringMat1 = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.75 });
    this.anomalyRing1 = new THREE.Mesh(ringGeo1, ringMat1);
    this.anomalyRing1.position.y = 1.35;
    this.anomalyRing1.rotation.x = Math.PI * 0.35;
    this.anomalyGroup.add(this.anomalyRing1);

    const ringGeo2 = new THREE.TorusGeometry(0.78, 0.015, 12, 32);
    const ringMat2 = new THREE.MeshBasicMaterial({ color: 0xa855f7, transparent: true, opacity: 0.65 });
    this.anomalyRing2 = new THREE.Mesh(ringGeo2, ringMat2);
    this.anomalyRing2.position.y = 1.35;
    this.anomalyRing2.rotation.y = Math.PI * 0.35;
    this.anomalyGroup.add(this.anomalyRing2);

    // Point Light illuminating nearby plants
    this.anomalyLight = new THREE.PointLight(0x06d6a0, 1.4, 8.0);
    this.anomalyLight.position.set(0, 1.35, 0);
    this.anomalyGroup.add(this.anomalyLight);

    // Diegetic 3D floating canvas billboard
    this.createAnomalyBillboard();
  }

  createAnomalyBillboard() {
    this.anomalyCanvas = document.createElement('canvas');
    this.anomalyCanvas.width = 512;
    this.anomalyCanvas.height = 140;
    this.anomalyCtx = this.anomalyCanvas.getContext('2d');
    this.anomalyTexture = new THREE.CanvasTexture(this.anomalyCanvas);

    const boardGeo = new THREE.PlaneGeometry(2.0, 0.55);
    const boardMat = new THREE.MeshBasicMaterial({
      map: this.anomalyTexture,
      transparent: true,
      side: THREE.DoubleSide
    });
    this.anomalyBoard = new THREE.Mesh(boardGeo, boardMat);
    this.anomalyBoard.position.set(0, 2.35, 0);
    this.anomalyGroup.add(this.anomalyBoard);

    this.updateAnomalyBillboard(false);
  }

  updateAnomalyBillboard(extracted = false) {
    const ctx = this.anomalyCtx;
    if (!ctx) return;
    ctx.clearRect(0, 0, 512, 140);

    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.beginPath();
    ctx.roundRect(10, 10, 492, 120, 20);
    ctx.fill();

    ctx.strokeStyle = extracted ? '#10b981' : '#06d6a0';
    ctx.lineWidth = 3;
    ctx.stroke();

    if (extracted) {
      ctx.fillStyle = '#10b981';
      ctx.font = 'bold 24px Outfit, sans-serif';
      ctx.fillText('✔ BIO-MINERAL VEIN DISCOVERED', 30, 48);

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 20px Outfit, sans-serif';
      ctx.fillText('+$2,000 CAPITAL · +350 XP AWARDED', 30, 80);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '16px Outfit, sans-serif';
      ctx.fillText('Sector 2 Crop Vitality Boosted to 125%', 30, 108);
    } else {
      ctx.fillStyle = '#06d6a0';
      ctx.font = 'bold 24px Outfit, sans-serif';
      ctx.fillText('💎 ANCIENT BIO-MINERAL ANOMALY', 30, 48);

      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 20px Outfit, sans-serif';
      ctx.fillText('NDVI 0.982 // GLACIAL NUTRIENT VEIN', 30, 80);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '16px Outfit, sans-serif';
      ctx.fillText('Approach with Drone or Farmer to Harvest', 30, 108);
    }

    this.anomalyTexture.needsUpdate = true;
  }

  setupGroundControlConsole() {
    // Base console pedestal materials
    const baseMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8, roughness: 0.2 });
    const chassisMat = new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.3, metalness: 0.85 });

    // =========================================================================
    // TERMINAL 1 (LEFT): AG-DRONE X4 // FLIGHT OPERATIONS & AVIONICS
    // =========================================================================
    this.consolePosition = new THREE.Vector3(37.5, 0.0, 7.2);
    this.consoleGroup = new THREE.Group();
    this.consoleGroup.name = 'DroneGroundStationConsole_FlightOps';
    this.consoleGroup.position.copy(this.consolePosition);
    this.consoleGroup.rotation.y = -Math.PI * 0.25;
    this.scene.add(this.consoleGroup);

    // Pedestal Stand 1
    const baseGeo = new THREE.CylinderGeometry(0.3, 0.38, 0.08, 16);
    const base1 = new THREE.Mesh(baseGeo, baseMat);
    base1.position.y = 0.04;
    this.consoleGroup.add(base1);

    const postGeo = new THREE.CylinderGeometry(0.08, 0.08, 1.1, 16);
    const post1 = new THREE.Mesh(postGeo, baseMat);
    post1.position.y = 0.58;
    this.consoleGroup.add(post1);

    // Angled Console Terminal Head 1
    const headGroup1 = new THREE.Group();
    headGroup1.position.set(0, 1.15, 0);
    headGroup1.rotation.x = -Math.PI * 0.18;
    this.consoleGroup.add(headGroup1);

    const chassisGeo = new THREE.BoxGeometry(0.72, 0.52, 0.08);
    const chassis1 = new THREE.Mesh(chassisGeo, chassisMat);
    headGroup1.add(chassis1);

    // Glowing border 1 (Cyan)
    const borderGeo = new THREE.BoxGeometry(0.74, 0.54, 0.02);
    const borderMat1 = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const border1 = new THREE.Mesh(borderGeo, borderMat1);
    border1.position.z = -0.02;
    headGroup1.add(border1);

    // Canvas 1 Texture
    const canvas1 = document.createElement('canvas');
    canvas1.width = 1024;
    canvas1.height = 768;
    this.screenCanvas = canvas1;
    this.screenCtx = canvas1.getContext('2d');
    this.screenTexture = new THREE.CanvasTexture(canvas1);

    const screenGeo = new THREE.PlaneGeometry(0.68, 0.48);
    const screenMat1 = new THREE.MeshBasicMaterial({ map: this.screenTexture });
    const screen1 = new THREE.Mesh(screenGeo, screenMat1);
    screen1.position.set(0, 0, 0.042);
    headGroup1.add(screen1);

    // =========================================================================
    // TERMINAL 2 (RIGHT): AG-SPECTRAL // BIO-MATRIX CROP HEALTH MONITOR
    // Placed right beside Terminal 1 in an ergonomic dual-screen command configuration
    // =========================================================================
    this.matrixConsolePosition = new THREE.Vector3(38.45, 0.0, 8.15);
    this.matrixConsoleGroup = new THREE.Group();
    this.matrixConsoleGroup.name = 'DroneGroundStationConsole_BioMatrix';
    this.matrixConsoleGroup.position.copy(this.matrixConsolePosition);
    this.matrixConsoleGroup.rotation.y = -Math.PI * 0.28; // Curved wrap angle towards player
    this.scene.add(this.matrixConsoleGroup);

    // Pedestal Stand 2
    const base2 = new THREE.Mesh(baseGeo, baseMat);
    base2.position.y = 0.04;
    this.matrixConsoleGroup.add(base2);

    const post2 = new THREE.Mesh(postGeo, baseMat);
    post2.position.y = 0.58;
    this.matrixConsoleGroup.add(post2);

    // Angled Console Terminal Head 2
    const headGroup2 = new THREE.Group();
    headGroup2.position.set(0, 1.15, 0);
    headGroup2.rotation.x = -Math.PI * 0.18;
    this.matrixConsoleGroup.add(headGroup2);

    const chassis2 = new THREE.Mesh(chassisGeo, chassisMat);
    headGroup2.add(chassis2);

    // Glowing border 2 (Crimson red when offline in standby, emerald green when activated)
    const borderMat2 = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    const border2 = new THREE.Mesh(borderGeo, borderMat2);
    border2.position.z = -0.02;
    headGroup2.add(border2);
    this.matrixConsoleBorderMat = borderMat2;

    // Canvas 2 Texture (Bio-Matrix Crop Health)
    const canvas2 = document.createElement('canvas');
    canvas2.width = 1024;
    canvas2.height = 768;
    this.matrixCanvas = canvas2;
    this.matrixCtx = canvas2.getContext('2d');
    this.matrixTexture = new THREE.CanvasTexture(canvas2);

    const screenMat2 = new THREE.MeshBasicMaterial({ map: this.matrixTexture });
    const screen2 = new THREE.Mesh(screenGeo, screenMat2);
    screen2.position.set(0, 0, 0.042);
    headGroup2.add(screen2);

    // Proximity Interactive 3D Floating Badge
    this.promptGroup = new THREE.Group();
    this.promptGroup.position.set(37.95, 1.55, 7.65);

    const promptCanvas = document.createElement('canvas');
    promptCanvas.width = 512;
    promptCanvas.height = 160;
    this.promptCanvas = promptCanvas;
    this.promptCtx = promptCanvas.getContext('2d');
    this.promptTexture = new THREE.CanvasTexture(promptCanvas);

    const promptPlaneGeo = new THREE.PlaneGeometry(0.95, 0.30);
    const promptPlaneMat = new THREE.MeshBasicMaterial({
      map: this.promptTexture,
      transparent: true,
      depthTest: false,
      side: THREE.DoubleSide
    });
    this.promptMesh = new THREE.Mesh(promptPlaneGeo, promptPlaneMat);
    this.promptGroup.add(this.promptMesh);
    this.promptGroup.visible = false;
    this.scene.add(this.promptGroup);

    this.renderScreenCanvas();
    this.renderMatrixCanvas(0);
    this.renderPromptCanvas();
  }

  setupRedThermalButton() {
    this.redButtonGroup = new THREE.Group();
    this.redButtonGroup.name = 'RedThermalActivationSwitch';
    this.redButtonGroup.position.copy(this.redButtonPosition);
    this.scene.add(this.redButtonGroup);

    // 1. Heavy industrial cast iron base flange
    const baseGeo = new THREE.CylinderGeometry(0.38, 0.44, 0.08, 16);
    const baseMat = new THREE.MeshStandardMaterial({
      color: 0x111827,
      roughness: 0.75,
      metalness: 0.8
    });
    const baseMesh = new THREE.Mesh(baseGeo, baseMat);
    baseMesh.position.y = 0.04;
    baseMesh.receiveShadow = true;
    this.redButtonGroup.add(baseMesh);

    // Hazard yellow/black warning ring on base
    const hazardGeo = new THREE.RingGeometry(0.28, 0.40, 24);
    const hazardMat = new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      side: THREE.DoubleSide
    });
    const hazardRing = new THREE.Mesh(hazardGeo, hazardMat);
    hazardRing.rotation.x = -Math.PI / 2;
    hazardRing.position.y = 0.082;
    this.redButtonGroup.add(hazardRing);

    // 2. Stainless steel machined collar housing
    const collarGeo = new THREE.CylinderGeometry(0.24, 0.28, 0.12, 24);
    const collarMat = new THREE.MeshStandardMaterial({
      color: 0x475569,
      roughness: 0.25,
      metalness: 0.9
    });
    const collarMesh = new THREE.Mesh(collarGeo, collarMat);
    collarMesh.position.y = 0.14;
    collarMesh.castShadow = true;
    this.redButtonGroup.add(collarMesh);

    // 3. LED Status Bezel Ring (Pulsing Red when offline, Solid Emerald Green when active)
    const ledRingGeo = new THREE.TorusGeometry(0.205, 0.02, 12, 32);
    this.buttonLedMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xef4444,
      emissiveIntensity: 0.8,
      roughness: 0.1
    });
    this.buttonLedRing = new THREE.Mesh(ledRingGeo, this.buttonLedMat);
    this.buttonLedRing.rotation.x = Math.PI / 2;
    this.buttonLedRing.position.y = 0.20;
    this.redButtonGroup.add(this.buttonLedRing);

    // 4. Emergency Mushroom Push-Button Assembly
    this.buttonStemGroup = new THREE.Group();
    this.buttonStemGroup.position.y = 0.20;
    this.redButtonGroup.add(this.buttonStemGroup);

    const capGeo = new THREE.CylinderGeometry(0.18, 0.19, 0.08, 24);
    this.buttonCapMat = new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      emissive: 0x991b1b,
      emissiveIntensity: 0.55,
      roughness: 0.3,
      metalness: 0.15
    });
    const capMesh = new THREE.Mesh(capGeo, this.buttonCapMat);
    capMesh.position.y = 0.04;
    capMesh.castShadow = true;
    this.buttonStemGroup.add(capMesh);

    const domeGeo = new THREE.SphereGeometry(0.18, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2);
    const domeMesh = new THREE.Mesh(domeGeo, this.buttonCapMat);
    domeMesh.position.y = 0.08;
    domeMesh.castShadow = true;
    this.buttonStemGroup.add(domeMesh);

    // 5. Point Light casting glow onto ground
    this.buttonLight = new THREE.PointLight(0xef4444, 1.8, 5.0);
    this.buttonLight.position.set(0, 0.35, 0);
    this.redButtonGroup.add(this.buttonLight);

    // 6. Holographic Mini Radar Projection (surfaces above button when pressed!)
    this.holoHoloGroup = new THREE.Group();
    this.holoHoloGroup.position.set(0, 0.52, 0);
    this.holoHoloGroup.visible = false;
    this.redButtonGroup.add(this.holoHoloGroup);

    const holoDomeGeo = new THREE.SphereGeometry(0.24, 16, 12);
    const holoDomeMat = new THREE.MeshBasicMaterial({
      color: 0x10b981,
      wireframe: true,
      transparent: true,
      opacity: 0.35
    });
    this.holoDome = new THREE.Mesh(holoDomeGeo, holoDomeMat);
    this.holoHoloGroup.add(this.holoDome);

    const holoBeamGeo = new THREE.ConeGeometry(0.22, 0.30, 16, 1, true);
    const holoBeamMat = new THREE.MeshBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.4,
      side: THREE.DoubleSide
    });
    this.holoBeam = new THREE.Mesh(holoBeamGeo, holoBeamMat);
    this.holoBeam.rotation.x = Math.PI;
    this.holoHoloGroup.add(this.holoBeam);

    // 7. Diegetic 3D Floating Action Prompt Billboard above button
    this.setupRedButtonPrompt();
  }

  setupRedButtonPrompt() {
    this.redPromptGroup = new THREE.Group();
    this.redPromptGroup.position.set(0, 0.72, 0);

    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 140;
    this.redPromptCanvas = canvas;
    this.redPromptCtx = canvas.getContext('2d');
    this.redPromptTexture = new THREE.CanvasTexture(canvas);

    const planeGeo = new THREE.PlaneGeometry(0.85, 0.24);
    const planeMat = new THREE.MeshBasicMaterial({
      map: this.redPromptTexture,
      transparent: true,
      depthTest: false,
      side: THREE.DoubleSide
    });
    this.redPromptMesh = new THREE.Mesh(planeGeo, planeMat);
    this.redPromptGroup.add(this.redPromptMesh);
    this.redPromptGroup.visible = false;
    this.redButtonGroup.add(this.redPromptGroup);

    this.renderRedButtonPromptCanvas();
  }

  renderRedButtonPromptCanvas() {
    const ctx = this.redPromptCtx;
    if (!ctx) return;
    ctx.clearRect(0, 0, 512, 140);

    ctx.fillStyle = 'rgba(10, 15, 26, 0.94)';
    ctx.beginPath();
    ctx.roundRect(16, 16, 480, 108, 16);
    ctx.fill();

    const isEngaged = this.isThermalScanningActive;
    ctx.strokeStyle = isEngaged ? '#10b981' : '#ef4444';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Red or Green status badge
    ctx.fillStyle = isEngaged ? '#10b981' : '#ef4444';
    ctx.beginPath();
    ctx.arc(52, 70, 12, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px Outfit, sans-serif';
    ctx.fillText(isEngaged ? 'THERMAL SCANNER ACTIVE' : 'PRESS RED SWITCH', 80, 58);

    ctx.fillStyle = isEngaged ? '#6ee7b7' : '#fca5a5';
    ctx.font = '16px Outfit, sans-serif';
    ctx.fillText(isEngaged ? 'FLIR Radar Online · Anomaly Unsealed' : 'Press [E] to engage thermal scanning', 80, 88);

    this.redPromptTexture.needsUpdate = true;
  }

  pressThermalActivationButton() {
    if (this.isThermalScanningActive) return;
    this.isThermalScanningActive = true;
    this.isRedButtonPressed = true;

    // 1. Physical button depression animation
    if (this.buttonStemGroup) {
      this.buttonStemGroup.position.y = 0.14; // Sinks down into housing
    }

    // 2. Change materials from red to illuminated emerald green
    if (this.buttonCapMat) {
      this.buttonCapMat.color.setHex(0x10b981);
      this.buttonCapMat.emissive.setHex(0x059669);
      this.buttonCapMat.emissiveIntensity = 0.9;
    }
    if (this.buttonLedMat) {
      this.buttonLedMat.color.setHex(0x10b981);
      this.buttonLedMat.emissive.setHex(0x10b981);
    }
    if (this.buttonLight) {
      this.buttonLight.color.setHex(0x10b981);
      this.buttonLight.intensity = 2.8;
    }

    // 3. Switch Terminal 2 border to emerald green
    if (this.matrixConsoleBorderMat) {
      this.matrixConsoleBorderMat.color.setHex(0x10b981);
    }

    // 4. Activate mini holographic radar projection above button
    if (this.holoHoloGroup) {
      this.holoHoloGroup.visible = true;
    }

    // 5. Update prompt billboard
    this.renderRedButtonPromptCanvas();

    // 6. Audio: Heavy industrial mechanical relay click + reactor power sweep
    if (this.audio) {
      if (this.audio.playEmergencySwitchClick) {
        this.audio.playEmergencySwitchClick();
      } else if (this.audio.playHitchSnap) {
        this.audio.playHitchSnap();
      }
      if (this.audio.playNDVIPing) {
        this.audio.playNDVIPing(true);
      }
    }

    // 7. Visceral camera tremor shake
    if (this.player && this.player.addCameraShake) {
      this.player.addCameraShake(0.09, 0.7);
    }

    // 8. SURPRISE: Unseal the ancient geothermal monolith in Field 2!
    this.unsealGeothermalAnomaly();

    // 9. Update Terminal 2 screen
    this.renderMatrixCanvas(0);

    // 10. Display cinematic HUD toast notification
    this.showThermalActivatedToast();

    console.log('🚨 EMERGENCY RED BUTTON PRESSED: Thermal Scanning Radar Activated!');
  }

  unsealGeothermalAnomaly() {
    if (!this.anomalyGroup) return;
    this.anomalyGroup.visible = true;
    this.isAnomalyRising = true;
    this.anomalyRiseProgress = 0.0;

    if (this.anomalyLight) {
      this.anomalyLight.intensity = 3.2;
      this.anomalyLight.color.setHex(0xf59e0b);
    }
    if (this.audio && this.audio.playSuccessFanfare) {
      setTimeout(() => this.audio.playSuccessFanfare(), 800);
    }
  }

  showThermalActivatedToast() {
    if (typeof document === 'undefined') return;
    let toast = document.getElementById('thermal-easteregg-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'thermal-easteregg-toast';
      toast.className = 'thermal-easteregg-toast';
      document.body.appendChild(toast);
    }

    toast.innerHTML = `
      <div class="toast-icon">🚨</div>
      <div class="toast-content">
        <div class="toast-title">EMERGENCY SWITCH ENGAGED // THERMAL SCANNING ONLINE</div>
        <div class="toast-desc">Subsurface radiometry active. An ancient geothermal mineral core has erupted in <strong>Field 2</strong>!</div>
      </div>
    `;

    toast.classList.add('visible');
    setTimeout(() => {
      toast.classList.remove('visible');
    }, 6500);
  }

  renderMatrixOfflineScreen(ctx, time = 0) {
    const grad = ctx.createLinearGradient(0, 0, 1024, 768);
    grad.addColorStop(0, '#060a12');
    grad.addColorStop(1, '#0c1322');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 768);

    // Subtle dark grid
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.08)';
    ctx.lineWidth = 1;
    for (let x = 0; x < 1024; x += 48) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 768); ctx.stroke();
    }
    for (let y = 0; y < 768; y += 48) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1024, y); ctx.stroke();
    }

    // Top Header Banner
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(32, 28, 960, 64);
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 2;
    ctx.strokeRect(32, 28, 960, 64);

    ctx.fillStyle = '#ef4444';
    ctx.font = 'bold 24px Outfit, sans-serif';
    ctx.fillText('TERMINAL 2 // AG-SPECTRAL THERMAL SCANNER', 52, 68);

    ctx.fillStyle = '#f87171';
    ctx.font = 'bold 16px Outfit, sans-serif';
    ctx.textAlign = 'right';
    const blink = Math.sin(time * 4) > 0;
    ctx.fillText(blink ? '● SENSORS LOCKED // STANDBY' : '○ SENSORS LOCKED // STANDBY', 968, 68);
    ctx.textAlign = 'left';

    // Central Security Card / Shield
    const cardX = 140, cardY = 135, cardW = 744, cardH = 485;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.beginPath();
    ctx.roundRect(cardX, cardY, cardW, cardH, 20);
    ctx.fill();
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.45)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Large Warning Icon
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(512, 235, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 50px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('!', 512, 252);

    // Main Status
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 36px Outfit, sans-serif';
    ctx.fillText('FLIR THERMAL RADAR LOCKED', 512, 330);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '20px Outfit, sans-serif';
    ctx.fillText('Crop Canopy Transpiration & Soil Thermography in Standby Mode', 512, 368);

    // Action Prompt Box
    ctx.fillStyle = 'rgba(239, 68, 68, 0.12)';
    ctx.beginPath();
    ctx.roundRect(190, 410, 644, 160, 16);
    ctx.fill();
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.55)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#fca5a5';
    ctx.font = 'bold 22px Outfit, sans-serif';
    ctx.fillText('HARDWARE AUTHORIZATION REQUIRED', 512, 452);

    ctx.fillStyle = '#ffffff';
    ctx.font = '18px Outfit, sans-serif';
    ctx.fillText('Locate the RED EMERGENCY SWITCH on the ground near the drone pad fence.', 512, 492);

    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 18px Outfit, sans-serif';
    ctx.fillText('Press [E] (or click) on the Red Switch to activate full FLIR Thermal Scanning.', 512, 528);
    ctx.textAlign = 'left';

    // Bottom Footer
    ctx.fillStyle = 'rgba(239, 68, 68, 0.12)';
    ctx.fillRect(32, 672, 960, 64);
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.3)';
    ctx.strokeRect(32, 672, 960, 64);

    ctx.fillStyle = '#f87171';
    ctx.font = 'bold 15px monospace';
    ctx.fillText('SYSTEM STATUS: SENSORS DORMANT · AWAITING HARDWARE INPUT FROM RED SWITCH', 56, 710);

    this.matrixTexture.needsUpdate = true;
  }

  renderScreenCanvas() {
    const ctx = this.screenCtx;
    if (!ctx) return;

    // Header gradient
    const grad = ctx.createLinearGradient(0, 0, 1024, 768);
    grad.addColorStop(0, '#090d16');
    grad.addColorStop(1, '#0f172a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 768);

    // Top Bar
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, 1024, 100);
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 38px Outfit, sans-serif';
    ctx.fillText('AG-DRONE X4 // FLIGHT OPERATIONS', 40, 65);

    // Status Pill
    const isFlying = this.state !== 'LANDED';
    ctx.fillStyle = isFlying ? 'rgba(34, 197, 94, 0.2)' : 'rgba(148, 163, 184, 0.2)';
    ctx.beginPath();
    ctx.roundRect(680, 24, 300, 52, 26);
    ctx.fill();
    ctx.fillStyle = isFlying ? '#22c55e' : '#94a3b8';
    ctx.font = 'bold 26px Outfit, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(isFlying ? '● MISSION ACTIVE' : '○ STANDBY ON PAD', 830, 60);
    ctx.textAlign = 'left';

    // Telemetry Grid
    const drawStat = (x, y, label, val, sub) => {
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.roundRect(x, y, 290, 140, 16);
      ctx.fill();
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#64748b';
      ctx.font = '22px Outfit, sans-serif';
      ctx.fillText(label, x + 24, y + 42);

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 44px Outfit, sans-serif';
      ctx.fillText(val, x + 24, y + 96);

      ctx.fillStyle = '#38bdf8';
      ctx.font = '20px Outfit, sans-serif';
      ctx.fillText(sub, x + 160, y + 96);
    };

    drawStat(40, 130, 'ALTITUDE', `${this.telemetry.altitude.toFixed(1)}m`, 'AGL');
    drawStat(365, 130, 'AIRSPEED', isFlying ? '25.8' : '0.0', 'km/h');
    drawStat(690, 130, 'BATTERY', `${this.telemetry.battery}%`, 'LiPo 6S');

    // Live Task Banner
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(40, 300, 940, 120, 16);
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 24px Outfit, sans-serif';
    ctx.fillText('ASSIGNED FLIGHT MISSION:', 64, 345);

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 34px Outfit, sans-serif';
    ctx.fillText(isFlying ? 'Green Crop Canopy Multispectral NDVI Survey' : 'System Ready · Standing By For Flight Directive', 64, 395);

    // Interactive Button
    const btnGrad = ctx.createLinearGradient(0, 460, 0, 720);
    if (isFlying) {
      btnGrad.addColorStop(0, '#ea580c');
      btnGrad.addColorStop(1, '#9a3412');
    } else {
      btnGrad.addColorStop(0, '#0284c7');
      btnGrad.addColorStop(1, '#0369a1');
    }
    ctx.fillStyle = btnGrad;
    ctx.beginPath();
    ctx.roundRect(140, 480, 740, 180, 36);
    ctx.fill();
    ctx.strokeStyle = isFlying ? '#f97316' : '#38bdf8';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 54px Outfit, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(isFlying ? 'COMMAND RETURN & LAND [E]' : 'LAUNCH CROP SURVEY MISSION [E]', 510, 575);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.font = '26px Outfit, sans-serif';
    ctx.fillText(isFlying ? 'Press E or click to recall drone back to launch pad' : 'Press E or click to launch autonomous field inspection', 510, 625);
    ctx.textAlign = 'left';

    this.screenTexture.needsUpdate = true;
  }

  renderMatrixCanvas(time = 0) {
    const ctx = this.matrixCtx;
    if (!ctx) return;

    // By default, thermal scanning is inactive until user presses the red emergency switch!
    if (!this.isThermalScanningActive) {
      this.renderMatrixOfflineScreen(ctx, time);
      return;
    }

    const isFlying = this.state !== 'LANDED';

    // 1. Sleek Cyber-Agronomy Monitor Background
    const grad = ctx.createLinearGradient(0, 0, 1024, 768);
    grad.addColorStop(0, '#03080e');
    grad.addColorStop(1, '#071520');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 768);

    // Subtle coordinate grid background
    ctx.strokeStyle = 'rgba(6, 182, 212, 0.06)';
    ctx.lineWidth = 1;
    for (let x = 0; x < 1024; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 768);
      ctx.stroke();
    }
    for (let y = 0; y < 768; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(1024, y);
      ctx.stroke();
    }

    // 2. Top Header Bar
    ctx.fillStyle = '#061a26';
    ctx.fillRect(0, 0, 1024, 76);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, 76);
    ctx.lineTo(1024, 76);
    ctx.stroke();

    // System Icon & Title
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 30px Outfit, sans-serif';
    ctx.fillText('🛰️ AG-THERMAL RADIOMETRIC SCANNER // FLIR LWIR', 28, 44);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '14px Outfit, sans-serif';
    ctx.fillText('PRECISION INFRARED CANOPY RADIOMETRY · CROP WATER STRESS INDEX (CWSI) MAPPING', 72, 66);

    // Live Status Pill
    ctx.fillStyle = isFlying ? 'rgba(16, 185, 129, 0.25)' : 'rgba(56, 189, 248, 0.2)';
    ctx.beginPath();
    ctx.roundRect(710, 16, 286, 44, 22);
    ctx.fill();
    ctx.strokeStyle = isFlying ? '#10b981' : '#38bdf8';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = isFlying ? '#34d399' : '#38bdf8';
    ctx.font = 'bold 18px Outfit, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(isFlying ? '● THERMAL SCAN ACTIVE' : '○ RADIOMETER ONLINE', 853, 44);
    ctx.textAlign = 'left';

    // 3. Hero Farm Radiometric Map Panel (Left/Center: X: 28, Y: 88, W: 630, H: 546)
    const mapBox = { x: 28, y: 88, w: 630, h: 546 };
    ctx.fillStyle = '#05101a';
    ctx.beginPath();
    ctx.roundRect(mapBox.x, mapBox.y, mapBox.w, mapBox.h, 12);
    ctx.fill();
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Map Header Banner
    ctx.fillStyle = '#081c2b';
    ctx.beginPath();
    ctx.roundRect(mapBox.x + 2, mapBox.y + 2, mapBox.w - 4, 38, [10, 10, 0, 0]);
    ctx.fill();

    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 16px Outfit, sans-serif';
    ctx.fillText('🗺️ TOP-DOWN FARM RADIOMETRIC MAP (AGROVERSE TOPOLOGY)', mapBox.x + 16, mapBox.y + 26);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '13px Outfit, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('SCALE: 1.8cm/PX · 8.0-14.0µm LWIR', mapBox.x + mapBox.w - 16, mapBox.y + 26);
    ctx.textAlign = 'left';

    // Inner Viewport for Farm Map Coordinates
    const mx = mapBox.x + 18, my = mapBox.y + 48, mw = mapBox.w - 36, mh = 430;
    ctx.fillStyle = '#0a1622';
    ctx.fillRect(mx, my, mw, mh);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.2)';
    ctx.strokeRect(mx, my, mw, mh);

    // Coordinate conversion function
    // Farm bounds: X: -42 to +46 (range 88m), Z: -22 to +84 (range 106m)
    const worldToMap = (wx, wz) => {
      const nx = THREE.MathUtils.clamp((wx - (-42)) / 88, 0, 1);
      const nz = THREE.MathUtils.clamp((wz - (-22)) / 106, 0, 1);
      return {
        x: mx + nx * mw,
        y: my + nz * mh
      };
    };

    // Radar coordinate grid ticks
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    for (let gx = 0; gx <= mw; gx += 50) {
      ctx.beginPath();
      ctx.moveTo(mx + gx, my);
      ctx.lineTo(mx + gx, my + mh);
      ctx.stroke();
    }
    for (let gy = 0; gy <= mh; gy += 50) {
      ctx.beginPath();
      ctx.moveTo(mx, my + gy);
      ctx.lineTo(mx + mw, my + gy);
      ctx.stroke();
    }

    // Compass Rose (N)
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.beginPath();
    ctx.arc(mx + mw - 24, my + 24, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.moveTo(mx + mw - 24, my + 13);
    ctx.lineTo(mx + mw - 28, my + 23);
    ctx.lineTo(mx + mw - 20, my + 23);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 9px Outfit, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('N', mx + mw - 24, my + 34);
    ctx.textAlign = 'left';

    // A. FARMHOUSE & BARN COMPLEX (X: -8..6, Z: -18..2)
    const fhTL = worldToMap(-8, -18);
    const fhBR = worldToMap(6, 2);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(fhTL.x, fhTL.y, fhBR.x - fhTL.x, fhBR.y - fhTL.y);
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1;
    ctx.strokeRect(fhTL.x, fhTL.y, fhBR.x - fhTL.x, fhBR.y - fhTL.y);

    ctx.fillStyle = '#64748b';
    ctx.font = 'bold 11px Outfit, sans-serif';
    ctx.fillText('FARMHOUSE // BARN HQ', fhTL.x + 4, fhTL.y + 14);

    // B. MACHINERY SHED & TRACTOR DOCK (X: -36..-25, Z: 2..13)
    const msTL = worldToMap(-36, 2);
    const msBR = worldToMap(-25, 13);
    ctx.fillStyle = '#162032';
    ctx.fillRect(msTL.x, msTL.y, msBR.x - msTL.x, msBR.y - msTL.y);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
    ctx.strokeRect(msTL.x, msTL.y, msBR.x - msTL.x, msBR.y - msTL.y);
    ctx.fillStyle = '#38bdf8';
    ctx.font = '10px Outfit, sans-serif';
    ctx.fillText('TRACTOR SHED', msTL.x + 3, msTL.y + 13);

    // C. DRONE LAUNCH PAD & STATION (X: 40.3, Z: 9.7)
    const dPad = worldToMap(40.3, 9.7);
    ctx.fillStyle = 'rgba(2, 132, 199, 0.2)';
    ctx.beginPath();
    ctx.arc(dPad.x, dPad.y, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 11px Outfit, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('H', dPad.x, dPad.y + 4);
    ctx.textAlign = 'left';
    ctx.font = '9px Outfit, sans-serif';
    ctx.fillText('DRONE PAD', dPad.x - 22, dPad.y + 24);

    // D. FIELD 3: SEEDBED & PLOWED ALLUVIUM (X: 0..44, Z: 48..78)
    const f3TL = worldToMap(0, 48);
    const f3BR = worldToMap(44, 78);
    ctx.fillStyle = '#1c1510';
    ctx.fillRect(f3TL.x, f3TL.y, f3BR.x - f3TL.x, f3BR.y - f3TL.y);
    ctx.strokeStyle = 'rgba(234, 88, 12, 0.5)';
    ctx.lineWidth = 1;
    ctx.strokeRect(f3TL.x, f3TL.y, f3BR.x - f3TL.x, f3BR.y - f3TL.y);

    // Tilled soil furrows in warm thermal tone (25.4°C)
    const numF3Rows = 8;
    const f3RowH = (f3BR.y - f3TL.y) / numF3Rows;
    for (let i = 0; i < numF3Rows; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#451a03' : '#78350f';
      ctx.fillRect(f3TL.x + 3, f3TL.y + i * f3RowH + 2, f3BR.x - f3TL.x - 6, f3RowH - 4);
    }
    ctx.fillStyle = '#fb923c';
    ctx.font = 'bold 11px Outfit, sans-serif';
    ctx.fillText('FIELD 3: SEEDBED (SOIL 25.4°C)', f3TL.x + 6, f3TL.y + 14);

    // Irrigation pump marker at (21.0, 51.5)
    const pumpPt = worldToMap(21.0, 51.5);
    ctx.fillStyle = '#06b6d4';
    ctx.beginPath();
    ctx.arc(pumpPt.x, pumpPt.y, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#67e8f9';
    ctx.font = '9px Outfit, sans-serif';
    ctx.fillText('💧 PUMP', pumpPt.x + 7, pumpPt.y + 3);

    // E. FIELD 2: ACTIVE GREEN CROP ROWS (WINTER WHEAT) (X: 2..40, Z: 15..43)
    // Rendered with high-resolution false-color FLIR thermal infrared gradient
    const f2TL = worldToMap(2, 15);
    const f2BR = worldToMap(40, 43);
    ctx.fillStyle = '#081724';
    ctx.fillRect(f2TL.x, f2TL.y, f2BR.x - f2TL.x, f2BR.y - f2TL.y);
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(f2TL.x, f2TL.y, f2BR.x - f2TL.x, f2BR.y - f2TL.y);

    const numF2Rows = 11;
    const f2RowH = (f2BR.y - f2TL.y) / numF2Rows;
    for (let r = 0; r < numF2Rows; r++) {
      const ry = f2TL.y + r * f2RowH;
      // Furrow baseline
      ctx.fillStyle = '#0d2230';
      ctx.fillRect(f2TL.x + 2, ry + 1, f2BR.x - f2TL.x - 4, f2RowH - 2);

      // Healthy transpiring vegetative crop row (Cooling 21.2°C - 22.8°C)
      const rowGrad = ctx.createLinearGradient(f2TL.x, 0, f2BR.x, 0);
      const shim = Math.sin(time * 3 + r * 0.7) * 0.08;
      rowGrad.addColorStop(0, '#06b6d4'); // 21.2°C (Cyan)
      rowGrad.addColorStop(THREE.MathUtils.clamp(0.3 + shim, 0.05, 0.95), '#10b981'); // 22.4°C (Emerald)
      rowGrad.addColorStop(THREE.MathUtils.clamp(0.65 - shim, 0.05, 0.95), '#059669'); // 22.8°C
      rowGrad.addColorStop(0.9, '#10b981');
      rowGrad.addColorStop(1, '#06b6d4');

      ctx.fillStyle = rowGrad;
      ctx.fillRect(f2TL.x + 4, ry + 3, f2BR.x - f2TL.x - 8, f2RowH - 5);
    }

    ctx.fillStyle = '#34d399';
    ctx.font = 'bold 12px Outfit, sans-serif';
    ctx.fillText('FIELD 2: GREEN CROP CANOPY (21.4°C · CWSI 0.14)', f2TL.x + 6, f2TL.y + 15);

    // F. GLACIAL BIO-MINERAL ANOMALY VEIN #98 (X: 26.5, Z: 28.0)
    const anomPt = worldToMap(26.5, 28.0);
    const hotPulse = 8 + Math.sin(time * 6) * 3;
    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(anomPt.x, anomPt.y, hotPulse, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(anomPt.x, anomPt.y, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fb7185';
    ctx.font = 'bold 10px Outfit, sans-serif';
    ctx.fillText('▲ HOTSPOT #98: +4.8°C', anomPt.x + 10, anomPt.y + 3);

    // G. AUTONOMOUS SURVEY FLIGHT ROUTE (Waypoints transect lines)
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    this.surveyWaypoints.forEach((wp, idx) => {
      const p = worldToMap(wp.x, wp.z);
      if (idx === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.stroke();
    ctx.setLineDash([]);

    // H. LIVE ROTATING THERMAL RADAR SWEEP BEAM
    const sweepCenter = worldToMap(
      isFlying ? this.droneRoot.position.x : 21.0,
      isFlying ? this.droneRoot.position.z : 28.0
    );
    const sweepAngle = (time * 1.6) % (Math.PI * 2);
    const sweepLen = 140;

    const sweepSectorGrad = ctx.createRadialGradient(
      sweepCenter.x, sweepCenter.y, 0,
      sweepCenter.x, sweepCenter.y, sweepLen
    );
    sweepSectorGrad.addColorStop(0, 'rgba(56, 189, 248, 0.35)');
    sweepSectorGrad.addColorStop(1, 'rgba(16, 185, 129, 0)');

    ctx.fillStyle = sweepSectorGrad;
    ctx.beginPath();
    ctx.moveTo(sweepCenter.x, sweepCenter.y);
    ctx.arc(sweepCenter.x, sweepCenter.y, sweepLen, sweepAngle - 0.45, sweepAngle);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(sweepCenter.x, sweepCenter.y);
    ctx.lineTo(
      sweepCenter.x + Math.cos(sweepAngle) * sweepLen,
      sweepCenter.y + Math.sin(sweepAngle) * sweepLen
    );
    ctx.stroke();

    // I. LIVE DRONE POSITION BLIP & SWATH FOOTPRINT
    const dronePt = worldToMap(this.droneRoot.position.x, this.droneRoot.position.z);

    // Swath circle
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(dronePt.x, dronePt.y, 14 + Math.sin(time * 5) * 3, 0, Math.PI * 2);
    ctx.stroke();

    // Drone 4-arm cross
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(dronePt.x - 7, dronePt.y - 7);
    ctx.lineTo(dronePt.x + 7, dronePt.y + 7);
    ctx.moveTo(dronePt.x - 7, dronePt.y + 7);
    ctx.lineTo(dronePt.x + 7, dronePt.y - 7);
    ctx.stroke();

    // Drone center pip
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(dronePt.x, dronePt.y, 3.5, 0, Math.PI * 2);
    ctx.fill();

    // Drone Telemetry Tag
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.beginPath();
    ctx.roundRect(dronePt.x + 10, dronePt.y - 12, 130, 24, 4);
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 11px Outfit, sans-serif';
    ctx.fillText(`AG-DRONE · ${this.telemetry.altitude.toFixed(1)}m`, dronePt.x + 14, dronePt.y + 4);

    // J. THERMAL FALSE-COLOR SPECTRUM SCALE LEGEND (Bottom of map)
    const legX = mx + 16, legY = my + mh + 14, legW = mw - 32, legH = 14;
    const legGrad = ctx.createLinearGradient(legX, 0, legX + legW, 0);
    legGrad.addColorStop(0, '#1e1b4b'); // 18°C Deep Blue
    legGrad.addColorStop(0.25, '#0284c7'); // 21°C Cyan
    legGrad.addColorStop(0.5, '#10b981'); // 23.5°C Green
    legGrad.addColorStop(0.75, '#f59e0b'); // 26.5°C Amber
    legGrad.addColorStop(1.0, '#ef4444'); // 30°C+ Hot Red
    ctx.fillStyle = legGrad;
    ctx.fillRect(legX, legY, legW, legH);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.strokeRect(legX, legY, legW, legH);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '12px Outfit, sans-serif';
    ctx.fillText('18.0°C [MIN]', legX, legY + 28);
    ctx.fillStyle = '#06b6d4';
    ctx.fillText('▲ 21.4°C [CANOPY]', legX + legW * 0.28, legY + 28);
    ctx.fillStyle = '#f59e0b';
    ctx.fillText('▲ 26.8°C [SOIL]', legX + legW * 0.70, legY + 28);
    ctx.fillStyle = '#ef4444';
    ctx.textAlign = 'right';
    ctx.fillText('30.0°C+ [MAX]', legX + legW, legY + 28);
    ctx.textAlign = 'left';

    // 4. Right Side Panel: THERMAL SCANNING READINGS & TELEMETRY (X: 668, Y: 88, W: 328, H: 546)
    const rightBox = { x: 668, y: 88, w: 328, h: 546 };
    ctx.fillStyle = '#05101a';
    ctx.beginPath();
    ctx.roundRect(rightBox.x, rightBox.y, rightBox.w, rightBox.h, 12);
    ctx.fill();
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Right Header Banner
    ctx.fillStyle = '#08201a';
    ctx.beginPath();
    ctx.roundRect(rightBox.x + 2, rightBox.y + 2, rightBox.w - 4, 38, [10, 10, 0, 0]);
    ctx.fill();

    ctx.fillStyle = '#10b981';
    ctx.font = 'bold 15px Outfit, sans-serif';
    ctx.fillText('🌡️ RADIOMETRIC SENSOR READINGS', rightBox.x + 14, rightBox.y + 26);

    // 4 Telemetry Cards
    const rx = rightBox.x + 14;
    const rw = rightBox.w - 28;

    const drawCard = (cy, label, val, sub, barVal, col) => {
      ctx.fillStyle = '#091924';
      ctx.beginPath();
      ctx.roundRect(rx, cy, rw, 76, 8);
      ctx.fill();
      ctx.strokeStyle = col + '55';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = '#94a3b8';
      ctx.font = 'bold 12px Outfit, sans-serif';
      ctx.fillText(label, rx + 12, cy + 20);

      ctx.fillStyle = col;
      ctx.font = 'bold 26px Outfit, sans-serif';
      ctx.fillText(val, rx + 12, cy + 48);

      ctx.fillStyle = '#cbd5e1';
      ctx.font = '11px Outfit, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(sub, rx + rw - 12, cy + 44);
      ctx.textAlign = 'left';

      // Bar
      ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.fillRect(rx + 12, cy + 58, rw - 24, 4);
      ctx.fillStyle = col;
      ctx.fillRect(rx + 12, cy + 58, (rw - 24) * THREE.MathUtils.clamp(barVal, 0, 1), 4);
    };

    const curThermal = (this.cropMetrics.thermal + Math.sin(time * 0.8) * 0.2).toFixed(1);
    drawCard(rightBox.y + 46, 'CANOPY TEMPERATURE (CWSI)', `${curThermal}°C`, 'Cooling: -2.3°C vs Air', 0.92, '#06b6d4');
    drawCard(rightBox.y + 130, 'SOIL BED RADIANCE', '26.8°C', 'Emissivity: 0.97 ε', 0.65, '#f59e0b');
    drawCard(rightBox.y + 214, 'CROP WATER STRESS INDEX', '0.14 CWSI', 'Optimal Hydration', 0.14, '#10b981');
    drawCard(rightBox.y + 298, 'THERMAL HOTSPOT DELTA', '+4.8°C ΔT', 'Anomaly #98 [Sector 2]', 0.88, '#f43f5e');

    // FLIR Sensor Specs Box
    const specY = rightBox.y + 386;
    ctx.fillStyle = '#071520';
    ctx.beginPath();
    ctx.roundRect(rx, specY, rw, 84, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
    ctx.stroke();

    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 11px Outfit, sans-serif';
    ctx.fillText('FLIR VUE PRO R 640 RADIOMETRY', rx + 10, specY + 18);

    const specs = [
      '• Spectral Band: 7.5 - 13.5 µm LWIR',
      '• Thermal NETD: < 40 mK (0.04°C resolution)',
      '• Sensor Ground Resolution: 1.8 cm / px',
      '• NUC Shutter: Auto-Calibrated'
    ];
    let spy = specY + 34;
    specs.forEach((s) => {
      ctx.fillStyle = '#94a3b8';
      ctx.font = '11px Outfit, sans-serif';
      ctx.fillText(s, rx + 10, spy);
      spy += 14;
    });

    // Agronomy Health Synthesis Alert Box
    const diagY = rightBox.y + 478;
    ctx.fillStyle = 'rgba(16, 185, 129, 0.12)';
    ctx.beginPath();
    ctx.roundRect(rx, diagY, rw, 56, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(16, 185, 129, 0.5)';
    ctx.stroke();

    ctx.fillStyle = '#34d399';
    ctx.font = 'bold 12px Outfit, sans-serif';
    ctx.fillText('✔ EVAPOTRANSPIRATION NOMINAL', rx + 10, diagY + 20);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '11px Outfit, sans-serif';
    ctx.fillText('Stomatal vapor flux active across all wheat rows.', rx + 10, diagY + 36);
    ctx.fillText('Zero drought stress or heat blight detected.', rx + 10, diagY + 49);

    // 5. Bottom Status Ribbon (X: 28, Y: 644, W: 968, H: 104)
    const botBox = { x: 28, y: 644, w: 968, h: 104 };
    ctx.fillStyle = '#061622';
    ctx.beginPath();
    ctx.roundRect(botBox.x, botBox.y, botBox.w, botBox.h, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.3)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Progress Bar
    ctx.fillStyle = '#0f2434';
    ctx.beginPath();
    ctx.roundRect(botBox.x + 20, botBox.y + 16, 380, 20, 10);
    ctx.fill();

    const pFill = (this.scanProgress / 100) * 380;
    const pGrad = ctx.createLinearGradient(botBox.x + 20, 0, botBox.x + 20 + pFill, 0);
    pGrad.addColorStop(0, '#0284c7');
    pGrad.addColorStop(1, '#10b981');
    ctx.fillStyle = pGrad;
    ctx.beginPath();
    ctx.roundRect(botBox.x + 20, botBox.y + 16, Math.max(pFill, 10), 20, 10);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px Outfit, sans-serif';
    ctx.fillText(`CANOPY THERMAL COVERAGE: ${this.scanProgress.toFixed(0)}%`, botBox.x + 30, botBox.y + 31);

    // Avionics Summary
    ctx.fillStyle = '#94a3b8';
    ctx.font = '13px Outfit, sans-serif';
    ctx.fillText(
      `AVIONICS: ALT ${this.telemetry.altitude.toFixed(1)}m AGL  ·  SPEED ${isFlying ? '25.8' : '0.0'} km/h  ·  BATTERY ${this.telemetry.battery}%  ·  RTK DUAL-FIX ±1.8cm`,
      botBox.x + 20,
      botBox.y + 60
    );

    // Interactive Controls Tag
    ctx.fillStyle = 'rgba(56, 189, 248, 0.12)';
    ctx.beginPath();
    ctx.roundRect(botBox.x + 20, botBox.y + 70, 928, 24, 6);
    ctx.fill();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
    ctx.stroke();

    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 12px Outfit, sans-serif';
    ctx.fillText('FLIGHT COMMAND DIRECTIVES:  Press [E] to Launch/Land Survey Flight  ·  Press [T] for Multispectral NDVI Heatmap', botBox.x + 32, botBox.y + 86);

    this.matrixTexture.needsUpdate = true;
  }

  renderPromptCanvas() {
    const ctx = this.promptCtx;
    if (!ctx) return;
    ctx.clearRect(0, 0, 512, 160);

    const isFlying = this.state !== 'LANDED';
    ctx.fillStyle = 'rgba(8, 14, 24, 0.95)';
    ctx.beginPath();
    ctx.roundRect(16, 16, 480, 128, 16);
    ctx.fill();

    ctx.strokeStyle = isFlying ? '#f97316' : '#0284c7';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Key badge
    ctx.fillStyle = isFlying ? 'rgba(234, 88, 12, 0.25)' : 'rgba(2, 132, 199, 0.25)';
    ctx.beginPath();
    ctx.roundRect(36, 36, 76, 88, 10);
    ctx.fill();
    ctx.strokeStyle = isFlying ? '#ea580c' : '#38bdf8';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = isFlying ? '#fb923c' : '#38bdf8';
    ctx.font = 'bold 50px Outfit, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('E', 74, 80);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 32px Outfit, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(isFlying ? 'RECALL & LAND DRONE' : 'LAUNCH CROP SURVEY', 132, 66);

    ctx.fillStyle = isFlying ? '#fdba74' : '#38bdf8';
    ctx.font = '20px Outfit, sans-serif';
    ctx.fillText(isFlying ? 'Return to Home Station' : 'Multispectral Thermal Mapping', 132, 104);

    this.promptTexture.needsUpdate = true;
  }

  toggleFlight() {
    if (this.state === 'LANDED') {
      this.launch();
    } else {
      this.returnAndLand();
    }
  }

  toggleNDVIMode(forceState = null) {
    this.isNDVIMode = forceState !== null ? forceState : !this.isNDVIMode;
    if (this.audio && this.audio.playNDVIPing) {
      this.audio.playNDVIPing(false);
    }
    this.updateHUDNDVIButton();
    console.log('Agricultural Drone NDVI Multispectral Mode:', this.isNDVIMode ? 'ACTIVE' : 'OFF');
    return this.isNDVIMode;
  }

  updateHUDNDVIButton() {
    const btn = document.getElementById('btn-hud-ndvi-toggle');
    const textEl = document.getElementById('btn-hud-ndvi-text');
    if (btn) {
      if (this.isNDVIMode) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    }
    if (textEl) {
      textEl.innerHTML = this.isNDVIMode
        ? 'NDVI Mode: <strong style="color:#22c55e">ACTIVE</strong> <kbd>T</kbd>'
        : 'NDVI Thermal Mode <kbd>T</kbd>';
    }
  }

  discoverAnomaly() {
    if (this.isSecretAnomalyDiscovered) return;
    this.isSecretAnomalyDiscovered = true;

    // Turn crystal radiant gold/emerald
    if (this.crystalMat) {
      this.crystalMat.color.setHex(0xfbbf24);
      this.crystalMat.emissive.setHex(0xf59e0b);
      this.crystalMat.emissiveIntensity = 1.0;
    }
    if (this.anomalyLight) {
      this.anomalyLight.color.setHex(0xfbbf24);
      this.anomalyLight.intensity = 2.5;
    }

    this.updateAnomalyBillboard(true);

    if (this.audio && this.audio.playNDVIPing) {
      this.audio.playNDVIPing(true);
    }

    if (this.onAnomalyDiscovered) {
      this.onAnomalyDiscovered();
    }
    console.log('🌟 EASTER EGG UNLOCKED: Ancient Glacial Bio-Mineral Anomaly Discovered!');
  }

  launch() {
    if (this.state !== 'LANDED') return;
    this.state = 'TAKEOFF';
    this.targetRotorSpeed = 35.0; // rad/s
    this.telemetry.task = 'Ascending to survey altitude...';
    this.renderScreenCanvas();
    this.renderMatrixCanvas(performance.now() * 0.001);
    this.renderPromptCanvas();

    if (this.audio && this.audio.setDroneMotors) {
      this.audio.setDroneMotors(true, 0.8);
    }
    console.log('Agricultural Drone launched! Ascending to survey altitude over green crops...');
  }

  returnAndLand() {
    if (this.state === 'LANDED') return;
    this.state = 'RETURNING';
    this.scanBeam.visible = false;
    this.scanRing.visible = false;
    this.telemetry.task = 'Returning to Launch Station...';
    this.renderScreenCanvas();
    this.renderMatrixCanvas(performance.now() * 0.001);
    this.renderPromptCanvas();
    console.log('Agricultural Drone recall initiated (RTH).');
  }

  update(delta, playerPosition) {
    const timeSec = performance.now() * 0.001;

    // 1. Rotor Blade Acceleration & Rotation
    this.rotorSpinSpeed = THREE.MathUtils.lerp(this.rotorSpinSpeed, this.targetRotorSpeed, delta * 4.0);
    if (this.rotorSpinSpeed > 0.05) {
      for (const blade of this.rotors) {
        blade.rotation.y += this.rotorSpinSpeed * delta;
      }
    }

    // 2. Autonomous Flight Navigation State Machine
    const pos = this.droneRoot.position;

    switch (this.state) {
      case 'TAKEOFF': {
        const targetY = this.homePosition.y + this.flightAltitude;
        pos.y = THREE.MathUtils.lerp(pos.y, targetY, delta * 1.5);
        this.telemetry.altitude = pos.y - this.homePosition.y;

        if (Math.abs(pos.y - targetY) < 0.25) {
          this.state = 'SURVEYING';
          this.scanBeam.visible = true;
          this.scanRing.visible = true;
          this.telemetry.task = 'NDVI Multispectral Crop Scanning';
          this.renderScreenCanvas();
          this.renderMatrixCanvas(timeSec);
          this.renderPromptCanvas();
        }
        break;
      }

      case 'SURVEYING': {
        // Fly towards current survey waypoint across green crop rows
        const targetWP = this.surveyWaypoints[this.currentWaypointIndex];
        const dir = new THREE.Vector3().subVectors(targetWP, pos);
        const dist = dir.length();

        if (dist > 1.2) {
          dir.normalize();
          pos.addScaledVector(dir, this.flightSpeed * delta);

          // Subtle realistic flight bank and yaw towards heading
          const targetYaw = Math.atan2(dir.x, dir.z);
          this.droneRoot.rotation.y = THREE.MathUtils.lerp(this.droneRoot.rotation.y, targetYaw, delta * 3.0);
          this.droneRoot.rotation.z = THREE.MathUtils.lerp(this.droneRoot.rotation.z, -dir.x * 0.15, delta * 4.0);
          this.droneRoot.rotation.x = THREE.MathUtils.lerp(this.droneRoot.rotation.x, dir.z * 0.15, delta * 4.0);
        } else {
          // Advance to next waypoint across the green field
          this.currentWaypointIndex = (this.currentWaypointIndex + 1) % this.surveyWaypoints.length;
        }

        // Advance scan progress over green field
        this.scanProgress = Math.min(100, this.scanProgress + delta * 2.8);
        if (this.scanProgress >= 100) {
          this.hasCompletedSurvey = true;
        }

        // Live fluctuation of sensor readings as drone sweeps foliage
        this.cropMetrics.ndvi = 0.85 + Math.sin(timeSec * 0.8) * 0.03;
        this.cropMetrics.moisture = 78.0 + Math.cos(timeSec * 0.5) * 2.2;
        this.cropMetrics.chlorophyll = 49.0 + Math.sin(timeSec * 0.6) * 1.6;
        this.cropMetrics.thermal = 21.4 + Math.sin(timeSec * 0.4) * 0.5;
        this.cropMetrics.pestRisk = 1.2 + Math.abs(Math.sin(timeSec * 0.2)) * 0.4;
        this.cropMetrics.yieldProjection = 8.7 + Math.sin(timeSec * 0.3) * 0.3;

        // Pulse scanning laser ring on the crops below
        if (this.scanRing) {
          const s = 1.0 + Math.sin(timeSec * 5.0) * 0.18;
          this.scanRing.scale.set(s, s, s);
        }
        this.telemetry.altitude = pos.y - this.homePosition.y;

        break;
      }

      case 'RETURNING': {
        // Return horizontally directly above home pad
        const targetAbovePad = new THREE.Vector3(this.homePosition.x, this.homePosition.y + this.flightAltitude, this.homePosition.z);
        const dir = new THREE.Vector3().subVectors(targetAbovePad, pos);
        const dist = dir.length();

        if (dist > 0.8) {
          dir.normalize();
          pos.addScaledVector(dir, this.flightSpeed * delta);
          const targetYaw = Math.atan2(dir.x, dir.z);
          this.droneRoot.rotation.y = THREE.MathUtils.lerp(this.droneRoot.rotation.y, targetYaw, delta * 3.0);
        } else {
          this.state = 'LANDING';
          this.droneRoot.rotation.set(0, 0, 0);
          this.telemetry.task = 'Descending to landing pad...';
          this.renderScreenCanvas();
          this.renderMatrixCanvas(timeSec);
          this.renderPromptCanvas();
        }
        this.telemetry.altitude = pos.y - this.homePosition.y;
        break;
      }

      case 'LANDING': {
        pos.y = THREE.MathUtils.lerp(pos.y, this.homePosition.y, delta * 1.8);
        pos.x = THREE.MathUtils.lerp(pos.x, this.homePosition.x, delta * 3.0);
        pos.z = THREE.MathUtils.lerp(pos.z, this.homePosition.z, delta * 3.0);
        this.droneRoot.rotation.set(0, 0, 0);
        this.telemetry.altitude = Math.max(0, pos.y - this.homePosition.y);

        if (Math.abs(pos.y - this.homePosition.y) < 0.04) {
          pos.copy(this.homePosition);
          this.state = 'LANDED';
          this.targetRotorSpeed = 0.0;
          this.telemetry.task = 'Landed safely on launch station';
          this.renderScreenCanvas();
          this.renderMatrixCanvas(timeSec);
          this.renderPromptCanvas();

          if (this.audio && this.audio.setDroneMotors) {
            this.audio.setDroneMotors(false, 0.0);
          }
          console.log('Agricultural Drone landed safely on pad.');
        }
        break;
      }
    }

    // 3. Ground Station Console Proximity & Prompt Badge (detects if near either console)
    if (playerPosition) {
      const distToConsole1 = playerPosition.distanceTo(this.consolePosition);
      const distToConsole2 = playerPosition.distanceTo(this.matrixConsolePosition);
      const minDist = Math.min(distToConsole1, distToConsole2);

      if (minDist < 3.2) {
        this.promptGroup.visible = true;
        this.promptGroup.lookAt(playerPosition.x, 1.5, playerPosition.z);
      } else {
        this.promptGroup.visible = false;
      }
    }

    // 3b. Emergency Red Switch Proximity & Pulsing Light
    if (this.redButtonGroup && playerPosition) {
      const distToButton = playerPosition.distanceTo(this.redButtonPosition);
      if (distToButton < 3.2) {
        this.redPromptGroup.visible = true;
        this.redPromptGroup.lookAt(playerPosition.x, 0.72, playerPosition.z);
      } else {
        this.redPromptGroup.visible = false;
      }

      // Standby beacon pulsing
      if (!this.isThermalScanningActive) {
        const pulse = 1.4 + Math.sin(timeSec * 4.5) * 0.7;
        if (this.buttonLight) this.buttonLight.intensity = pulse;
        if (this.buttonLedMat) this.buttonLedMat.emissiveIntensity = 0.5 + Math.sin(timeSec * 4.5) * 0.4;
      } else if (this.holoHoloGroup && this.holoHoloGroup.visible) {
        // Spin mini holographic radar dome above the activated switch
        this.holoHoloGroup.rotation.y += delta * 2.4;
      }
    }

    // 4. Multispectral NDVI False-Color Heatmap & Bio-Mineral Anomaly Updates
    const targetOpacity = this.isNDVIMode ? 1.0 : 0.0;
    this.ndviOpacity = THREE.MathUtils.lerp(this.ndviOpacity, targetOpacity, delta * 3.5);
    if (this.ndviPlane) {
      this.ndviPlane.material.opacity = this.ndviOpacity * 0.88;
      this.ndviPlane.visible = this.ndviOpacity > 0.005;
    }

    if (this.anomalyGroup && this.anomalyGroup.visible) {
      // Subterranean unsealing rise animation
      if (this.isAnomalyRising) {
        this.anomalyRiseProgress = Math.min(1.0, this.anomalyRiseProgress + delta * 0.45);
        const startY = -3.2;
        const targetY = 0.18;
        this.anomalyGroup.position.y = THREE.MathUtils.lerp(startY, targetY, this.anomalyRiseProgress);
        if (this.anomalyRiseProgress >= 1.0) {
          this.isAnomalyRising = false;
        }
      }

      const t = timeSec * 2.5;
      if (this.anomalyCrystal) {
        this.anomalyCrystal.position.y = 1.35 + Math.sin(t) * 0.12;
        this.anomalyCrystal.rotation.y += delta * 1.2;
        this.anomalyCrystal.rotation.z += delta * 0.6;
      }
      if (this.anomalyRing1) {
        this.anomalyRing1.rotation.z += delta * 1.8;
      }
      if (this.anomalyRing2) {
        this.anomalyRing2.rotation.x += delta * 1.5;
      }
      if (this.anomalyGroundRing) {
        const ringScale = 1.0 + Math.sin(t * 1.5) * 0.12;
        this.anomalyGroundRing.scale.set(ringScale, ringScale, ringScale);
      }
      if (this.anomalyPillar) {
        this.anomalyPillar.rotation.y += delta * 0.8;
      }
      if (this.anomalyBoard && playerPosition) {
        this.anomalyBoard.lookAt(playerPosition.x, 2.35, playerPosition.z);
      }

      // Check Proximity for Anomaly Discovery (by autonomous drone or player)
      if (this.isThermalScanningActive && !this.isSecretAnomalyDiscovered) {
        const droneDist = this.droneRoot.position.distanceTo(this.secretAnomalyPosition);
        const playerDist = playerPosition ? playerPosition.distanceTo(this.secretAnomalyPosition) : 999;
        if (droneDist < 5.8 || playerDist < 4.2) {
          this.discoverAnomaly();
        }
      }
    }

    // 5. Live Continuous Thermal Scanner Screen Update (approx 14 fps)
    if (timeSec - this.lastMatrixRenderTime > 0.07) {
      this.lastMatrixRenderTime = timeSec;
      this.renderMatrixCanvas(timeSec);
    }
  }
}
